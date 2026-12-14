import { Router } from 'express';
import { createOrder, listOrders } from '../services/orderService';
import { parseDeliveryInput } from '../validation/deliveryValidation';
import { parseOrderInput } from '../validation/orderValidation';

export const orderRoutes = Router();

// GET /api/orders  → histórico de compras
orderRoutes.get('/', async (_req, res) => {
  res.json(await listOrders());
});

// POST /api/orders  { items: [{ productId, quantity }], delivery?: { cep, number, complement? } }
// Sem "delivery" é retirada na loja. Com ele, o backend calcula o frete de novo (não confia no frontend).
orderRoutes.post('/', async (req, res) => {
  const items = parseOrderInput(req.body);
  const delivery = req.body?.delivery ? parseDeliveryInput(req.body.delivery) : null;
  const order = await createOrder(items, delivery);
  res.status(201).json(order);
});
