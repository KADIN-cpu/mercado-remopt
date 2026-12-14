import { Router } from 'express';
import { badRequest } from '../errors/AppError';
import { requireAdmin } from '../middlewares/requireAdmin';
import { acknowledgeOrder, createProduct, getDashboard, listAllOrders, updateProduct } from '../services/adminService';
import { getShippingRules, saveShippingRules } from '../services/shippingRules';
import { parseNewProduct, parseProductUpdate, parseShippingRules } from '../validation/adminValidation';

/** Painel de administração. Todas as rotas exigem login com uma conta admin. */
export const adminRoutes = Router();
adminRoutes.use(requireAdmin);

const parseId = (value: string): number => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0 || id > 2_147_483_647) throw badRequest('id inválido');
  return id;
};

// GET /api/admin/dashboard → totais de pedidos, faturamento, pendentes e estoque baixo
adminRoutes.get('/dashboard', async (_req, res) => {
  res.json(await getDashboard());
});

// GET /api/admin/orders → todos os pedidos, com acknowledgedAt (nulo = novo)
adminRoutes.get('/orders', async (_req, res) => {
  res.json(await listAllOrders());
});

// POST /api/admin/orders/:id/acknowledge → admin confirma que viu o pedido
adminRoutes.post('/orders/:id/acknowledge', async (req, res) => {
  res.json(await acknowledgeOrder(parseId(req.params.id)));
});

// POST /api/admin/products { name, priceCents, stock }
adminRoutes.post('/products', async (req, res) => {
  res.status(201).json(await createProduct(parseNewProduct(req.body)));
});

// PATCH /api/admin/products/:id { name?, priceCents?, stock? }
adminRoutes.patch('/products/:id', async (req, res) => {
  res.json(await updateProduct(parseId(req.params.id), parseProductUpdate(req.body)));
});

// GET e PUT /api/admin/shipping-rules → regras do frete
adminRoutes.get('/shipping-rules', async (_req, res) => {
  res.json(await getShippingRules());
});
adminRoutes.put('/shipping-rules', async (req, res) => {
  res.json(await saveShippingRules(parseShippingRules(req.body)));
});
