import { Router } from 'express';
import { createOrder, listOrders } from '../services/orderService';
import { parseOrderInput } from '../validation/orderValidation';

export const orderRoutes = Router();

// GET /api/orders  → histórico de compras
orderRoutes.get('/', async (_req, res) => {
  res.json(await listOrders());
});

// POST /api/orders  { items: [{ productId, quantity }] }  → finaliza a compra
orderRoutes.post('/', async (req, res) => {
  const items = parseOrderInput(req.body);
  const order = await createOrder(items);
  res.status(201).json(order);
});
