import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { notFound } from '../src/errors/AppError';
import { Order } from '../src/models';
import { lookupCep } from '../src/services/geo/cepProvider';
import { geocode } from '../src/services/geo/geocoder';
import { deliveryFeeCents, etaMinutes, isDeliverable, shippingForOrder } from '../src/services/shippingRules';
import { app, countOrders, createProduct, postOrder, stockOf } from './helpers';

// Os testes não dependem da internet: CEP e mapa são substituídos por respostas fixas.
// A distância usa a estimativa em linha reta (sem chave do Google no ambiente de teste).
vi.mock('../src/services/geo/cepProvider', () => ({ lookupCep: vi.fn() }));
vi.mock('../src/services/geo/geocoder', () => ({ geocode: vi.fn() }));

const STORE = { lat: -23.5503, lng: -46.634 };
const NEAR = { lat: STORE.lat + 0.018, lng: STORE.lng }; // ~2 km em linha reta
const FAR = { lat: -23.9, lng: -46.634 }; // ~39 km: fora da área

const paulista = { cep: '01310100', street: 'Avenida Paulista', neighborhood: 'Bela Vista', city: 'São Paulo', state: 'SP' };

beforeEach(() => {
  vi.mocked(lookupCep).mockResolvedValue(paulista);
  vi.mocked(geocode).mockResolvedValue(NEAR);
});

describe('Regras do frete', () => {
  it('cobra R$ 5,00 fixos + R$ 1,50 por km, em centavos inteiros', () => {
    expect(deliveryFeeCents(0)).toBe(500);
    expect(deliveryFeeCents(10_000)).toBe(2000);
    expect(deliveryFeeCents(3_333)).toBe(1000); // 5,00 + 4,9995 → arredonda para 5,00
  });

  it('dá frete grátis a partir de R$ 150,00 e entrega até 20 km', () => {
    expect(shippingForOrder(1200, 14_999)).toBe(1200);
    expect(shippingForOrder(1200, 15_000)).toBe(0);
    expect(isDeliverable(20_000)).toBe(true);
    expect(isDeliverable(20_001)).toBe(false);
  });

  it('prevê o prazo com 20 min de separação, arredondado de 5 em 5', () => {
    expect(etaMinutes(0)).toBe(20);
    expect(etaMinutes(7 * 60)).toBe(30); // 27 min → 30
  });
});

describe('POST /api/shipping/quote', () => {
  it('devolve endereço, distância, prazo e taxa', async () => {
    const res = await request(app).post('/api/shipping/quote').send({ cep: '01310-100', number: '1000', complement: 'apto 12' });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      address: { ...paulista, number: '1000', complement: 'apto 12' },
      formattedAddress: 'Avenida Paulista, 1000 (apto 12) - Bela Vista, São Paulo/SP - CEP 01310-100',
      location: NEAR,
      deliverable: true,
      source: 'estimate',
    });
    expect(res.body.distanceMeters).toBeGreaterThan(2000);
    expect(res.body.distanceMeters).toBeLessThan(3500);
    expect(res.body.feeCents).toBe(deliveryFeeCents(res.body.distanceMeters));
  });

  it('recusa CEP inválido (400), CEP inexistente (404) e endereço fora do mapa (422)', async () => {
    const invalid = await request(app).post('/api/shipping/quote').send({ cep: '123', number: '1' });
    expect(invalid.status).toBe(400);

    const noNumber = await request(app).post('/api/shipping/quote').send({ cep: '01310100', number: ' ' });
    expect(noNumber.status).toBe(400);

    vi.mocked(lookupCep).mockRejectedValueOnce(notFound('CEP não encontrado'));
    const unknown = await request(app).post('/api/shipping/quote').send({ cep: '99999999', number: '1' });
    expect(unknown.status).toBe(404);

    vi.mocked(geocode).mockResolvedValueOnce(null);
    const notOnMap = await request(app).post('/api/shipping/quote').send({ cep: '01310100', number: '1' });
    expect(notOnMap.status).toBe(422);
    expect(notOnMap.body.code).toBe('ADDRESS_NOT_FOUND');
  });
});

describe('POST /api/orders com entrega', () => {
  it('soma o frete calculado no backend ao total e guarda o endereço', async () => {
    const arroz = await createProduct('Arroz', 2790, 10);

    const res = await postOrder({
      items: [{ productId: arroz.id, quantity: 1 }],
      delivery: { cep: '01310100', number: '1000' },
      shippingCents: 0, // valor enviado pelo frontend é ignorado
    });

    expect(res.status).toBe(201);
    const fee = deliveryFeeCents(res.body.delivery.distanceMeters);
    expect(res.body).toMatchObject({
      itemsSubtotalCents: 2790,
      shippingCents: fee,
      totalCents: 2790 + fee,
      delivery: { type: 'entrega', address: 'Avenida Paulista, 1000 - Bela Vista, São Paulo/SP - CEP 01310-100' },
    });

    const saved = await Order.findByPk(res.body.id);
    expect(saved?.shippingCents).toBe(fee);
    expect(saved?.deliveryType).toBe('entrega');
  });

  it('não cobra frete a partir de R$ 150,00', async () => {
    const azeite = await createProduct('Azeite', 3990, 10);

    const res = await postOrder({ items: [{ productId: azeite.id, quantity: 4 }], delivery: { cep: '01310100', number: '1' } });

    expect(res.status).toBe(201);
    expect(res.body.shippingCents).toBe(0);
    expect(res.body.totalCents).toBe(15_960);
  });

  it('sem endereço é retirada na loja, sem frete', async () => {
    const cafe = await createProduct('Café', 1890, 10);

    const res = await postOrder({ items: [{ productId: cafe.id, quantity: 1 }] });

    expect(res.body).toMatchObject({ shippingCents: 0, totalCents: 1890, delivery: { type: 'retirada', address: null } });
  });

  it('fora da área de entrega responde 422 e não altera nada', async () => {
    vi.mocked(geocode).mockResolvedValue(FAR);
    const leite = await createProduct('Leite', 529, 10);

    const res = await postOrder({ items: [{ productId: leite.id, quantity: 2 }], delivery: { cep: '01310100', number: '1' } });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('OUT_OF_DELIVERY_AREA');
    expect(await stockOf(leite.id)).toBe(10);
    expect(await countOrders()).toEqual({ orders: 0, items: 0 });
  });
});

describe('PUT /api/auth/address', () => {
  it('exige login e salva o endereço na conta', async () => {
    expect((await request(app).put('/api/auth/address').send({ cep: '01310100', number: '10' })).status).toBe(401);

    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      firstName: 'Ana', lastName: 'Souza', gender: 'feminino', email: 'ana@exemplo.com', password: 'senha-segura-123',
    });

    const res = await agent.put('/api/auth/address').send({ cep: '01310-100', number: '10', complement: 'casa 2' });

    expect(res.status).toBe(200);
    expect(res.body.address).toEqual({ ...paulista, number: '10', complement: 'casa 2' });
    expect((await agent.get('/api/auth/me')).body.address.number).toBe('10');
  });
});
