import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, createProduct, postOrder } from './helpers';

describe('GET /api/orders', () => {
  it('começa vazio', async () => {
    const res = await request(app).get('/api/orders');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('lista as compras da mais recente para a mais antiga, com data, total e itens', async () => {
    const arroz = await createProduct('Arroz', 2790, 10);
    const cafe = await createProduct('Café', 1890, 10);

    await postOrder({ items: [{ productId: arroz.id, quantity: 1 }] });
    await postOrder({
      items: [
        { productId: cafe.id, quantity: 2 },
        { productId: arroz.id, quantity: 1 },
      ],
    });

    const res = await request(app).get('/api/orders');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);

    const [maisRecente, maisAntiga] = res.body;
    expect(maisRecente.totalCents).toBe(2 * 1890 + 2790);
    expect(maisRecente.items).toEqual([
      { productId: cafe.id, productName: 'Café', quantity: 2, unitPriceCents: 1890, subtotalCents: 3780 },
      { productId: arroz.id, productName: 'Arroz', quantity: 1, unitPriceCents: 2790, subtotalCents: 2790 },
    ]);
    expect(maisAntiga.totalCents).toBe(2790);
    expect(new Date(maisRecente.createdAt).getTime()).toBeGreaterThanOrEqual(
      new Date(maisAntiga.createdAt).getTime(),
    );
  });

  it('mantém o preço do momento da compra mesmo se o produto mudar depois', async () => {
    const cafe = await createProduct('Café', 1890, 10);
    await postOrder({ items: [{ productId: cafe.id, quantity: 1 }] });

    await cafe.update({ name: 'Café especial', priceCents: 2500 });

    const res = await request(app).get('/api/orders');
    expect(res.body[0].items[0]).toMatchObject({ productName: 'Café', unitPriceCents: 1890 });
  });
});
