import { Router } from 'express';
import { createOrder } from '../services/orderService';
import { parseOrderInput } from '../validation/orderValidation';

export const orderRoutes = Router();

// POST /api/orders  { items: [{ productId, quantity }] }
orderRoutes.post('/', async (req, res) => {
  const items = parseOrderInput(req.body);
  const order = await createOrder(items);
  res.status(201).json(order);
});
