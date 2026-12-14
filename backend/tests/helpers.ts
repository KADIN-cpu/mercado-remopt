import request from 'supertest';
import { createApp } from '../src/app';
import { Order, OrderItem, Product } from '../src/models';

export const app = createApp();

export function createProduct(name: string, priceCents: number, stock: number) {
  return Product.create({ name, priceCents, stock });
}

export function postOrder(body: unknown) {
  return request(app).post('/api/orders').send(body as object);
}

export async function stockOf(productId: number): Promise<number> {
  const product = await Product.findByPk(productId, { rejectOnEmpty: true });
  return product.stock;
}

/** Quantas compras e itens de compra existem no banco. */
export async function countOrders() {
  return { orders: await Order.count(), items: await OrderItem.count() };
}
