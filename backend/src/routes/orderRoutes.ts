import { Router } from 'express';
import { badRequest } from '../errors/AppError';
import { createOrder, getOrder, listOrders } from '../services/orderService';
import { parseDeliveryInput } from '../validation/deliveryValidation';
import { parseOrderInput } from '../validation/orderValidation';
import { parsePaymentInput } from '../validation/paymentValidation';

export const orderRoutes = Router();

// GET /api/orders  → histórico de compras
orderRoutes.get('/', async (_req, res) => {
  res.json(await listOrders());
});

// GET /api/orders/:id  → um pedido (tela de acompanhamento, com a previsão de chegada)
orderRoutes.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0 || id > 2_147_483_647) throw badRequest('id inválido');
  res.json(await getOrder(id));
});

// POST /api/orders
// { items: [{ productId, quantity }], delivery?: { cep, number, complement? },
//   payment?: { method, card?: { number, holder, expiry, cvv }, cashGivenCents? } }
// Sem "delivery" é retirada na loja. O frete, o total e o troco são calculados no backend.
orderRoutes.post('/', async (req, res) => {
  const items = parseOrderInput(req.body);
  const delivery = req.body?.delivery ? parseDeliveryInput(req.body.delivery) : null;
  const payment = req.body?.payment ? parsePaymentInput(req.body.payment) : null;
  const order = await createOrder(items, delivery, payment);
  res.status(201).json(order);
});
