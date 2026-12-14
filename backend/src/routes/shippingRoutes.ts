import { Router } from 'express';
import { lookupCep } from '../services/geo/cepProvider';
import { quoteShipping } from '../services/shippingService';
import { getShippingRules } from '../services/shippingRules';
import { parseCep, parseDeliveryInput } from '../validation/deliveryValidation';

export const shippingRoutes = Router();

// GET /api/shipping/rules → taxa fixa, por km, frete grátis e raio de entrega
shippingRoutes.get('/rules', async (_req, res) => {
  res.json(await getShippingRules());
});

// GET /api/shipping/cep/01310100 → rua, bairro, cidade e UF do CEP
shippingRoutes.get('/cep/:cep', async (req, res) => {
  res.json(await lookupCep(parseCep(req.params.cep)));
});

// POST /api/shipping/quote { cep, number, complement? } → endereço, mapa, distância, prazo e frete
shippingRoutes.post('/quote', async (req, res) => {
  res.json(await quoteShipping(parseDeliveryInput(req.body)));
});
