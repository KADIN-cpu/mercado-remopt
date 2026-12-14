import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_USER, ensureAdminUser } from '../src/database/testUser';
import { Order, Product, User } from '../src/models';
import { lookupCep } from '../src/services/geo/cepProvider';
import { geocode } from '../src/services/geo/geocoder';
import { app, createProduct, postOrder } from './helpers';

vi.mock('../src/services/geo/cepProvider', () => ({ lookupCep: vi.fn() }));
vi.mock('../src/services/geo/geocoder', () => ({ geocode: vi.fn() }));

/** Agente HTTP já logado como admin (guarda o cookie de sessão). */
async function loginAsAdmin() {
  await ensureAdminUser();
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email: ADMIN_USER.email, password: ADMIN_USER.password });
  expect(res.status).toBe(200);
  expect(res.body.role).toBe('admin');
  return agent;
}

beforeEach(() => {
  vi.mocked(lookupCep).mockResolvedValue({ cep: '01310100', street: 'Avenida Paulista', neighborhood: 'Bela Vista', city: 'São Paulo', state: 'SP' });
  vi.mocked(geocode).mockResolvedValue({ lat: -23.5503, lng: -46.634 }); // na porta da loja: 0 km
});

describe('Acesso ao painel', () => {
  it('responde 401 sem login, 403 para cliente e 200 para admin', async () => {
    expect((await request(app).get('/api/admin/dashboard')).status).toBe(401);

    const customer = request.agent(app);
    await customer.post('/api/auth/register').send({
      firstName: 'Ana', lastName: 'Souza', gender: 'feminino', email: 'ana@exemplo.com', password: 'senha-segura-123',
    });
    const forbidden = await customer.get('/api/admin/dashboard');
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.code).toBe('FORBIDDEN');

    const admin = await loginAsAdmin();
    expect((await admin.get('/api/admin/dashboard')).status).toBe(200);
  });

  it('a conta admin não pode ser tomada por quem se cadastrou antes com o mesmo e-mail', async () => {
    await request(app).post('/api/auth/register').send({
      firstName: 'Intruso', lastName: 'X', gender: 'outro', email: ADMIN_USER.email, password: 'senha-do-intruso',
    });

    await ensureAdminUser();

    const intruder = await request(app).post('/api/auth/login').send({ email: ADMIN_USER.email, password: 'senha-do-intruso' });
    expect(intruder.status).toBe(401);
    expect((await User.findOne({ where: { email: ADMIN_USER.email } }))?.role).toBe('admin');
  });
});

describe('Dashboard e confirmação de pedidos', () => {
  it('conta pedidos, faturamento, pendentes e atrasados (mais de 5 min sem confirmação)', async () => {
    const admin = await loginAsAdmin();
    const arroz = await createProduct('Arroz', 2790, 10);
    await createProduct('Açúcar', 499, 0);
    await createProduct('Azeite', 3990, 3);

    const first = await postOrder({ items: [{ productId: arroz.id, quantity: 1 }] });
    const second = await postOrder({ items: [{ productId: arroz.id, quantity: 2 }] });
    // O primeiro pedido chegou há 6 minutos e ninguém confirmou.
    await Order.update({ createdAt: new Date(Date.now() - 6 * 60_000) }, { where: { id: first.body.id }, silent: true });

    const dashboard = (await admin.get('/api/admin/dashboard')).body;
    expect(dashboard.orders).toEqual({ total: 2, today: expect.any(Number), pending: 2, overdue: 1 });
    expect(dashboard.revenue.totalCents).toBe(3 * 2790);
    expect(dashboard.products).toMatchObject({ total: 3, outOfStock: 1 });
    expect(dashboard.products.lowStock.map((p: { name: string }) => p.name)).toEqual(['Azeite']);
    expect(dashboard.ackDeadlineMinutes).toBe(5);

    const ack = await admin.post(`/api/admin/orders/${second.body.id}/acknowledge`);
    expect(ack.status).toBe(200);
    expect(ack.body.acknowledgedAt).toEqual(expect.any(String));

    // Confirmar de novo não muda a data.
    const again = await admin.post(`/api/admin/orders/${second.body.id}/acknowledge`);
    expect(again.body.acknowledgedAt).toBe(ack.body.acknowledgedAt);

    expect((await admin.get('/api/admin/dashboard')).body.orders).toMatchObject({ pending: 1, overdue: 1 });
    expect((await admin.post('/api/admin/orders/999/acknowledge')).status).toBe(404);
  });

  it('pedidos novos chegam sem confirmação na lista do admin', async () => {
    const admin = await loginAsAdmin();
    const cafe = await createProduct('Café', 1890, 10);
    await postOrder({ items: [{ productId: cafe.id, quantity: 1 }] });

    const orders = (await admin.get('/api/admin/orders')).body;
    expect(orders).toHaveLength(1);
    expect(orders[0].acknowledgedAt).toBeNull();
  });
});

describe('Produtos pelo painel', () => {
  it('cadastra e edita produtos, validando os dados', async () => {
    const admin = await loginAsAdmin();

    const created = await admin.post('/api/admin/products').send({ name: '  Farinha de trigo 1 kg ', priceCents: 649, stock: 30 });
    expect(created.status).toBe(201);
    expect(created.body).toEqual({ id: expect.any(Number), name: 'Farinha de trigo 1 kg', priceCents: 649, stock: 30 });

    const edited = await admin.patch(`/api/admin/products/${created.body.id}`).send({ priceCents: 699 });
    expect(edited.body).toMatchObject({ name: 'Farinha de trigo 1 kg', priceCents: 699, stock: 30 });

    expect((await admin.post('/api/admin/products').send({ name: 'X', priceCents: 0, stock: 1 })).status).toBe(400);
    expect((await admin.post('/api/admin/products').send({ name: 'X', priceCents: 10.5, stock: 1 })).status).toBe(400);
    expect((await admin.patch(`/api/admin/products/${created.body.id}`).send({ stock: -1 })).status).toBe(400);
    expect((await admin.patch(`/api/admin/products/${created.body.id}`).send({})).status).toBe(400);
    expect((await admin.patch('/api/admin/products/999').send({ stock: 1 })).status).toBe(404);
    expect(await Product.count()).toBe(1);
  });
});

describe('Regras de frete pelo painel', () => {
  it('salva as regras e o frete passa a usá-las', async () => {
    const admin = await loginAsAdmin();
    const rules = { baseFeeCents: 800, perKmCents: 200, freeShippingFromCents: 50_000, maxDistanceMeters: 10_000, preparationMinutes: 15 };

    const saved = await admin.put('/api/admin/shipping-rules').send(rules);
    expect(saved.status).toBe(200);
    expect(saved.body).toEqual(rules);
    expect((await request(app).get('/api/shipping/rules')).body).toEqual(rules);

    // Cliente na porta da loja (0 km): paga só a nova taxa fixa.
    const leite = await createProduct('Leite', 529, 10);
    const order = await postOrder({ items: [{ productId: leite.id, quantity: 1 }], delivery: { cep: '01310100', number: '1' } });
    expect(order.body.shippingCents).toBe(800);

    const invalid = await admin.put('/api/admin/shipping-rules').send({ ...rules, perKmCents: -5 });
    expect(invalid.status).toBe(400);
  });
});
