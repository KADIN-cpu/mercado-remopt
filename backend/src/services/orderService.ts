import { AppError, conflict, notFound } from '../errors/AppError';
import { sequelize } from '../database/sequelize';
import { Order, OrderItem, Product } from '../models';
import type { DeliveryType, PaymentStatus } from '../models/Order';
import type { DeliveryInput } from '../validation/deliveryValidation';
import type { OrderItemInput } from '../validation/orderValidation';
import type { PaymentInput } from '../validation/paymentValidation';
import { quoteShipping, type ShippingQuote } from './shippingService';
import { getShippingRules, shippingForOrder } from './shippingRules';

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
  /** Soma dos itens, sem frete. */
  itemsSubtotalCents: number;
  shippingCents: number;
  /** Itens + frete. */
  totalCents: number;
  delivery: { type: DeliveryType; address: string | null; distanceMeters: number | null };
  /** Quando o admin confirmou o pedido (nulo = novo, aguardando). */
  acknowledgedAt: Date | null;
  /** Nulo nos pedidos feitos antes de existir pagamento. */
  payment: {
    method: string;
    status: PaymentStatus | null;
    cardBrand: string | null;
    cardLast4: string | null;
    cashGivenCents: number | null;
    changeCents: number | null;
  } | null;
  /** Previsão de chegada (entrega) ou de ficar pronto (retirada). */
  estimatedReadyAt: Date | null;
  items: OrderItemDTO[];
}

const formatBRL = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export interface InsufficientStockDetail {
  productId: number;
  productName: string;
  available: number;
  requested: number;
}

function toOrderDTO(order: Order, items: OrderItemDTO[]): OrderDTO {
  return {
    id: order.id,
    createdAt: order.createdAt,
    itemsSubtotalCents: order.totalCents - order.shippingCents,
    shippingCents: order.shippingCents,
    totalCents: order.totalCents,
    delivery: { type: order.deliveryType, address: order.deliveryAddress, distanceMeters: order.deliveryDistanceM },
    acknowledgedAt: order.acknowledgedAt ?? null,
    payment: order.paymentMethod
      ? {
          method: order.paymentMethod,
          status: order.paymentStatus ?? null,
          cardBrand: order.cardBrand ?? null,
          cardLast4: order.cardLast4 ?? null,
          cashGivenCents: order.cashGivenCents ?? null,
          changeCents: order.changeCents ?? null,
        }
      : null,
    estimatedReadyAt: order.estimatedReadyAt ?? null,
    items,
  };
}

/** Um pedido pelo id (para a tela de acompanhamento). */
export async function getOrder(id: number): Promise<OrderDTO> {
  const order = await Order.findByPk(id, { include: [{ model: OrderItem, as: 'items' }], order: [[{ model: OrderItem, as: 'items' }, 'id', 'ASC']] });
  if (!order) throw notFound(`Pedido ${id} não encontrado`);
  return toOrderDTO(
    order,
    (order.items ?? []).map((item) => ({
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      subtotalCents: item.unitPriceCents * item.quantity,
    })),
  );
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

  return orders.map((order) =>
    toOrderDTO(
      order,
      (order.items ?? []).map((item) => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        unitPriceCents: item.unitPriceCents,
        subtotalCents: item.unitPriceCents * item.quantity,
      })),
    ),
  );
}

/**
 * Finaliza uma compra. É tudo ou nada: roda numa transação, e qualquer erro
 * (produto inexistente, falta de estoque, falha no banco) desfaz tudo.
 * Sem `delivery`, é retirada na loja (frete 0). O pagamento é SIMULADO: nada é cobrado de verdade.
 */
export async function createOrder(
  items: OrderItemInput[],
  delivery: DeliveryInput | null = null,
  payment: PaymentInput | null = null,
): Promise<OrderDTO> {
  // Cartão de teste de recusa: o "banco" recusa antes de qualquer coisa ser gravada.
  if (payment?.card?.declineTest) {
    throw new AppError(402, 'Pagamento recusado pela operadora do cartão. Tente outro cartão ou outra forma de pagamento.', 'PAYMENT_DECLINED');
  }

  // 0. Frete: calculado ANTES da transação, porque consulta serviços externos (CEP, mapa).
  //    Assim as linhas de estoque não ficam travadas esperando a internet.
  let quote: ShippingQuote | null = null;
  if (delivery) {
    quote = await quoteShipping(delivery);
    if (!quote.deliverable) {
      throw new AppError(
        422,
        `Ainda não entregamos neste endereço: fica a ${(quote.distanceMeters / 1000).toFixed(1)} km da loja (limite de ${quote.maxDistanceMeters / 1000} km).`,
        'OUT_OF_DELIVERY_AREA',
      );
    }
  }
  // Previsão: tempo da entrega (separação + trajeto) ou só a separação, na retirada.
  const etaMinutes = quote ? quote.etaMinutes : (await getShippingRules()).preparationMinutes;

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
    const itemsSubtotalCents = lines.reduce((sum, line) => sum + line.subtotalCents, 0);
    // Frete grátis é decidido aqui, com o subtotal real do banco.
    const shippingCents = quote ? shippingForOrder(quote.feeCents, itemsSubtotalCents, quote.freeShippingFromCents) : 0;
    const totalCents = itemsSubtotalCents + shippingCents;

    // Dinheiro na entrega: o troco é calculado aqui, sobre o total REAL (itens + frete).
    let changeCents: number | null = null;
    if (payment?.method === 'entrega_dinheiro' && payment.cashGivenCents !== null) {
      if (payment.cashGivenCents < totalCents) {
        throw new AppError(
          422,
          `O valor em dinheiro (${formatBRL(payment.cashGivenCents)}) é menor que o total do pedido (${formatBRL(totalCents)}).`,
          'INSUFFICIENT_CASH',
          { totalCents, cashGivenCents: payment.cashGivenCents },
        );
      }
      changeCents = payment.cashGivenCents - totalCents;
    }

    // 4. Registra a compra e os itens, com o preço unitário do momento.
    const order = await Order.create(
      {
        totalCents,
        shippingCents,
        paymentMethod: payment?.method ?? null,
        paymentStatus: payment ? (payment.method.startsWith('entrega_') ? 'na_entrega' : 'pago') : null,
        cardBrand: payment?.card?.brand ?? null,
        cardLast4: payment?.card?.last4 ?? null,
        cashGivenCents: payment?.method === 'entrega_dinheiro' ? payment.cashGivenCents : null,
        changeCents,
        estimatedReadyAt: new Date(Date.now() + etaMinutes * 60_000),
        deliveryType: quote ? 'entrega' : 'retirada',
        deliveryAddress: quote?.formattedAddress ?? null,
        deliveryDistanceM: quote?.distanceMeters ?? null,
      },
      { transaction },
    );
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

    return toOrderDTO(
      order,
      lines.map(({ product, quantity, subtotalCents }) => ({
        productId: product.id,
        productName: product.name,
        quantity,
        unitPriceCents: product.priceCents,
        subtotalCents,
      })),
    );
  });
}
