import { Op, QueryTypes } from 'sequelize';
import { sequelize } from '../database/sequelize';
import { notFound } from '../errors/AppError';
import { Order, Product } from '../models';
import type { ProductInput } from '../validation/adminValidation';
import { listOrders, type OrderDTO } from './orderService';
import { toProductDTO, type ProductDTO } from './productService';

/** Prazo para o admin confirmar um pedido novo antes de ele aparecer como "precisa de atenção". */
export const ACK_DEADLINE_MINUTES = 5;
const LOW_STOCK_LIMIT = 5;

export interface Dashboard {
  orders: { total: number; today: number; pending: number; overdue: number };
  revenue: { totalCents: number; todayCents: number };
  products: { total: number; outOfStock: number; lowStock: ProductDTO[] };
  ackDeadlineMinutes: number;
}

/** Números do painel. "Hoje" é o dia no horário de Brasília. */
export async function getDashboard(): Promise<Dashboard> {
  const [row] = await sequelize.query<Record<string, string | number>>(
    `SELECT
       count(*)                                                        AS total,
       coalesce(sum(total_cents), 0)                                   AS revenue,
       count(*) FILTER (WHERE created_at >= today.start)               AS today,
       coalesce(sum(total_cents) FILTER (WHERE created_at >= today.start), 0) AS today_revenue,
       count(*) FILTER (WHERE acknowledged_at IS NULL)                 AS pending,
       count(*) FILTER (WHERE acknowledged_at IS NULL
                          AND created_at < now() - make_interval(mins => :deadline)) AS overdue
     FROM orders,
          (SELECT date_trunc('day', now() AT TIME ZONE 'America/Sao_Paulo')
                    AT TIME ZONE 'America/Sao_Paulo' AS start) AS today`,
    { type: QueryTypes.SELECT, replacements: { deadline: ACK_DEADLINE_MINUTES } },
  );

  const [totalProducts, outOfStock, lowStock] = await Promise.all([
    Product.count(),
    Product.count({ where: { stock: 0 } }),
    Product.findAll({
      where: { stock: { [Op.between]: [1, LOW_STOCK_LIMIT] } },
      order: [['stock', 'ASC'], ['name', 'ASC']],
    }),
  ]);

  return {
    // count/sum do Postgres chegam como texto (bigint); Number() converte.
    orders: { total: Number(row.total), today: Number(row.today), pending: Number(row.pending), overdue: Number(row.overdue) },
    revenue: { totalCents: Number(row.revenue), todayCents: Number(row.today_revenue) },
    products: { total: totalProducts, outOfStock, lowStock: lowStock.map(toProductDTO) },
    ackDeadlineMinutes: ACK_DEADLINE_MINUTES,
  };
}

export const listAllOrders = listOrders;

/** Marca o pedido como visto pelo admin. Confirmar de novo não muda a data da primeira confirmação. */
export async function acknowledgeOrder(id: number): Promise<OrderDTO> {
  const order = await Order.findByPk(id);
  if (!order) throw notFound(`Pedido ${id} não encontrado`);
  if (!order.acknowledgedAt) {
    order.acknowledgedAt = new Date();
    await order.save();
  }
  const orders = await listOrders();
  return orders.find((o) => o.id === id)!;
}

export async function createProduct(input: ProductInput): Promise<ProductDTO> {
  return toProductDTO(await Product.create(input));
}

export async function updateProduct(id: number, changes: Partial<ProductInput>): Promise<ProductDTO> {
  const product = await Product.findByPk(id);
  if (!product) throw notFound(`Produto ${id} não encontrado`);
  await product.update(changes);
  return toProductDTO(product);
}
