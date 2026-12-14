import { conflict, notFound } from '../errors/AppError';
import { sequelize } from '../database/sequelize';
import { Order, OrderItem, Product } from '../models';
import type { OrderItemInput } from '../validation/orderValidation';

export interface OrderItemDTO {
  productId: number;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  subtotalCents: number;
}

export interface OrderDTO {
  id: number;
  createdAt: Date;
  totalCents: number;
  items: OrderItemDTO[];
}

export interface InsufficientStockDetail {
  productId: number;
  productName: string;
  available: number;
  requested: number;
}

/** Lista as compras, da mais recente para a mais antiga, com seus itens. */
export async function listOrders(): Promise<OrderDTO[]> {
  const orders = await Order.findAll({
    include: [{ model: OrderItem, as: 'items' }],
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
      [{ model: OrderItem, as: 'items' }, 'id', 'ASC'],
    ],
  });

  return orders.map((order) => ({
    id: order.id,
    createdAt: order.createdAt,
    totalCents: order.totalCents,
    items: (order.items ?? []).map((item) => ({
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      subtotalCents: item.unitPriceCents * item.quantity,
    })),
  }));
}

/**
 * Finaliza uma compra. É tudo ou nada: roda numa transação, e qualquer erro
 * (produto inexistente, falta de estoque, falha no banco) desfaz tudo.
 */
export async function createOrder(items: OrderItemInput[]): Promise<OrderDTO> {
  return sequelize.transaction(async (transaction) => {
    // 1. Busca e TRAVA as linhas dos produtos (SELECT ... FOR UPDATE).
    //    Outra compra dos mesmos produtos fica esperando até esta transação terminar,
    //    e então lê o estoque já atualizado. Isso impede que duas compras simultâneas
    //    vendam a mesma unidade. A ordem por id evita deadlock entre compras concorrentes.
    const products = await Product.findAll({
      where: { id: items.map((item) => item.productId) },
      order: [['id', 'ASC']],
      lock: transaction.LOCK.UPDATE,
      transaction,
    });
    const productsById = new Map(products.map((product) => [product.id, product]));

    // 2. Confere se todos os produtos existem e têm estoque suficiente.
    const missingIds = items.map((item) => item.productId).filter((id) => !productsById.has(id));
    if (missingIds.length > 0) {
      throw notFound(`Produto não encontrado: id ${missingIds.join(', ')}`, { productIds: missingIds });
    }

    const insufficient: InsufficientStockDetail[] = [];
    for (const item of items) {
      const product = productsById.get(item.productId)!;
      if (product.stock < item.quantity) {
        insufficient.push({
          productId: product.id,
          productName: product.name,
          available: product.stock,
          requested: item.quantity,
        });
      }
    }
    if (insufficient.length > 0) {
      const names = insufficient.map((d) => `${d.productName} (disponível: ${d.available})`).join(', ');
      throw conflict(`Estoque insuficiente para: ${names}`, 'INSUFFICIENT_STOCK', insufficient);
    }

    // 3. Calcula o total com os preços do banco (nunca com valores vindos do frontend).
    //    Tudo em centavos inteiros: 10 + 20 = 30, sem erro de ponto flutuante.
    const lines = items.map((item) => {
      const product = productsById.get(item.productId)!;
      return { product, quantity: item.quantity, subtotalCents: product.priceCents * item.quantity };
    });
    const totalCents = lines.reduce((sum, line) => sum + line.subtotalCents, 0);

    // 4. Registra a compra e os itens, com o preço unitário do momento.
    const order = await Order.create({ totalCents }, { transaction });
    await OrderItem.bulkCreate(
      lines.map(({ product, quantity }) => ({
        orderId: order.id,
        productId: product.id,
        productName: product.name,
        quantity,
        unitPriceCents: product.priceCents,
      })),
      { transaction },
    );

    // 5. Baixa o estoque. As linhas estão travadas, então o valor lido continua válido.
    for (const { product, quantity } of lines) {
      await product.decrement('stock', { by: quantity, transaction });
    }

    return {
      id: order.id,
      createdAt: order.createdAt,
      totalCents,
      items: lines.map(({ product, quantity, subtotalCents }) => ({
        productId: product.id,
        productName: product.name,
        quantity,
        unitPriceCents: product.priceCents,
        subtotalCents,
      })),
    };
  });
}
