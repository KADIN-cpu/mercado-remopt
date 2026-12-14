import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, createProduct } from './helpers';

describe('GET /api/products', () => {
  it('lista os produtos em ordem alfabética, com preço em centavos e estoque', async () => {
    await createProduct('Leite', 529, 50);
    await createProduct('Açúcar', 499, 0);
    await createProduct('Café', 1890, 12);

    const res = await request(app).get('/api/products');

    expect(res.status).toBe(200);
    expect(res.body.map((p: { name: string }) => p.name)).toEqual(['Açúcar', 'Café', 'Leite']);
    expect(res.body[0]).toEqual({ id: expect.any(Number), name: 'Açúcar', priceCents: 499, stock: 0 });
  });

  it('busca por nome, sem diferenciar maiúsculas e minúsculas', async () => {
    await createProduct('Arroz branco', 2790, 10);
    await createProduct('Arroz integral', 3190, 10);
    await createProduct('Feijão', 849, 10);

    const res = await request(app).get('/api/products').query({ search: 'ARROZ' });

    expect(res.body.map((p: { name: string }) => p.name)).toEqual(['Arroz branco', 'Arroz integral']);
  });

  it('trata % e _ na busca como texto, não como curinga', async () => {
    await createProduct('Arroz', 2790, 10);

    const res = await request(app).get('/api/products').query({ search: '%' });

    expect(res.body).toEqual([]);
  });
});
