import { Router } from 'express';
import { listProducts } from '../services/productService';

export const productRoutes = Router();

// GET /api/products?search=arroz
productRoutes.get('/', async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  res.json(await listProducts(search));
});
