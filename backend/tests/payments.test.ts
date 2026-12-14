import request from 'supertest';
import { QueryTypes } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sequelize } from '../src/database/sequelize';
import { lookupCep } from '../src/services/geo/cepProvider';
import { geocode } from '../src/services/geo/geocoder';
import { deliveryFeeCents } from '../src/services/shippingRules';
import { app, countOrders, createProduct, postOrder, stockOf } from './helpers';

vi.mock('../src/services/geo/cepProvider', () => ({ lookupCep: vi.fn() }));
vi.mock('../src/services/geo/geocoder', () => ({ geocode: vi.fn() }));

const card = { number: '4111 1111 1111 1111', holder: 'ANA SOUZA', expiry: '12/30', cvv: '123' };
const minutesFromNow = (iso: string) => Math.round((new Date(iso).getTime() - Date.now()) / 60_000);

beforeEach(() => {
  vi.mocked(lookupCep).mockResolvedValue({ cep: '01310100', street: 'Avenida Paulista', neighborhood: 'Bela Vista', city: 'São Paulo', state: 'SP' });
  vi.mocked(geocode).mockResolvedValue({ lat: -23.5503 + 0.018, lng: -46.634 }); // ~2 km da loja
});

describe('Pagamento no site (simulado)', () => {
  it('Pix: pedido pago, com previsão de ficar pronto (retirada = 20 min de separação)', async () => {
    const arroz = await createProduct('Arroz', 2790, 10);

    const res = await postOrder({ items: [{ productId: arroz.id, quantity: 1 }], payment: { method: 'pix' } });

    expect(res.status).toBe(201);
    expect(res.body.payment).toMatchObject({ method: 'pix', status: 'pago', changeCents: null });
    expect(minutesFromNow(res.body.estimatedReadyAt)).toBe(20);
  });

  it('cartão de crédito: guarda só bandeira e 4 últimos dígitos, nunca o número nem o CVV', async () => {
    const arroz = await createProduct('Arroz', 2790, 10);

    const res = await postOrder({ items: [{ productId: arroz.id, quantity: 1 }], payment: { method: 'credito', card } });

    expect(res.status).toBe(201);
    expect(res.body.payment).toMatchObject({ method: 'credito', status: 'pago', cardBrand: 'Visa', cardLast4: '1111' });
    const rows = await sequelize.query('SELECT * FROM orders', { type: QueryTypes.SELECT });
    expect(JSON.stringify(rows)).not.toContain('4111111111111111');
    expect(JSON.stringify(rows)).not.toContain('"123"');
  });

  it.each([
    ['número que não passa no Luhn', { ...card, number: '4111 1111 1111 1112' }],
    ['cartão vencido', { ...card, expiry: '01/20' }],
    ['CVV com letras', { ...card, cvv: '12a' }],
    ['sem nome', { ...card, holder: '' }],
  ])('recusa com 400: %s, sem criar pedido', async (_caso, badCard) => {
    const arroz = await createProduct('Arroz', 2790, 10);

    const res = await postOrder({ items: [{ productId: arroz.id, quantity: 1 }], payment: { method: 'debito', card: badCard } });

    expect(res.status).toBe(400);
    expect(await countOrders()).toEqual({ orders: 0, items: 0 });
  });

  it('cartão de teste de recusa: 402 e nada muda (tudo ou nada)', async () => {
    const arroz = await createProduct('Arroz', 2790, 10);

    const res = await postOrder({
      items: [{ productId: arroz.id, quantity: 2 }],
      payment: { method: 'credito', card: { ...card, number: '4000 0000 0000 0002' } },
    });

    expect(res.status).toBe(402);
    expect(res.body.code).toBe('PAYMENT_DECLINED');
    expect(await stockOf(arroz.id)).toBe(10);
    expect(await countOrders()).toEqual({ orders: 0, items: 0 });
  });

  it('forma de pagamento desconhecida: 400', async () => {
    const arroz = await createProduct('Arroz', 2790, 10);
    const res = await postOrder({ items: [{ productId: arroz.id, quantity: 1 }], payment: { method: 'boleto' } });
    expect(res.status).toBe(400);
  });
});

describe('Pagamento na entrega', () => {
  it('dinheiro: calcula o troco sobre itens + frete, e a previsão de chegada inclui o trajeto', async () => {
    const arroz = await createProduct('Arroz', 2790, 10);

    const res = await postOrder({
      items: [{ productId: arroz.id, quantity: 2 }],
      delivery: { cep: '01310100', number: '1000' },
      payment: { method: 'entrega_dinheiro', cashGivenCents: 10_000 },
    });

    expect(res.status).toBe(201);
    const fee = deliveryFeeCents(res.body.delivery.distanceMeters);
    const total = 2 * 2790 + fee;
    expect(res.body.totalCents).toBe(total);
    expect(res.body.payment).toMatchObject({ method: 'entrega_dinheiro', status: 'na_entrega', cashGivenCents: 10_000, changeCents: 10_000 - total });
    expect(minutesFromNow(res.body.estimatedReadyAt)).toBeGreaterThan(20); // separação + trajeto
  });

  it('dinheiro menor que o total: 422 e nada muda', async () => {
    const arroz = await createProduct('Arroz', 2790, 10);

    const res = await postOrder({
      items: [{ productId: arroz.id, quantity: 2 }],
      delivery: { cep: '01310100', number: '1000' },
      payment: { method: 'entrega_dinheiro', cashGivenCents: 5000 }, // menor que 55,80 + frete
    });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('INSUFFICIENT_CASH');
    expect(await stockOf(arroz.id)).toBe(10);
    expect(await countOrders()).toEqual({ orders: 0, items: 0 });
  });

  it('dinheiro sem valor informado = valor exato, sem troco; cartão na entrega não pede dados', async () => {
    const leite = await createProduct('Leite', 529, 10);

    const cash = await postOrder({ items: [{ productId: leite.id, quantity: 1 }], payment: { method: 'entrega_dinheiro' } });
    const debit = await postOrder({ items: [{ productId: leite.id, quantity: 1 }], payment: { method: 'entrega_debito' } });

    expect(cash.body.payment).toMatchObject({ status: 'na_entrega', cashGivenCents: null, changeCents: null });
    expect(debit.body.payment).toMatchObject({ method: 'entrega_debito', status: 'na_entrega', cardLast4: null });
  });
});

describe('GET /api/orders/:id', () => {
  it('devolve o pedido com pagamento e previsão; 404 se não existe', async () => {
    const cafe = await createProduct('Café', 1890, 10);
    const created = await postOrder({ items: [{ productId: cafe.id, quantity: 1 }], payment: { method: 'pix' } });

    const res = await request(app).get(`/api/orders/${created.body.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: created.body.id, totalCents: 1890, payment: { method: 'pix' } });
    expect(res.body.estimatedReadyAt).toEqual(expect.any(String));
    expect((await request(app).get('/api/orders/999')).status).toBe(404);
  });
});
