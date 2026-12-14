import { describe, expect, it } from 'vitest';
import { OrderItem, Order } from '../src/models';
import { countOrders, createProduct, postOrder, stockOf } from './helpers';

describe('POST /api/orders: compra com sucesso', () => {
  it('registra a compra e diminui o estoque', async () => {
    const arroz = await createProduct('Arroz', 2790, 10);
    const feijao = await createProduct('Feijão', 849, 5);

    const res = await postOrder({
      items: [
        { productId: arroz.id, quantity: 3 },
        { productId: feijao.id, quantity: 5 },
      ],
    });

    expect(res.status).toBe(201);
    expect(res.body.totalCents).toBe(3 * 2790 + 5 * 849);
    expect(res.body.items).toHaveLength(2);

    expect(await stockOf(arroz.id)).toBe(7);
    expect(await stockOf(feijao.id)).toBe(0); // comprar todo o estoque é permitido

    const order = await Order.findByPk(res.body.id, { include: [{ model: OrderItem, as: 'items' }] });
    expect(order?.totalCents).toBe(12_615);
    expect(order?.createdAt).toBeInstanceOf(Date);
    expect(order?.items?.map((i) => [i.productId, i.quantity, i.unitPriceCents])).toEqual(
      expect.arrayContaining([
        [arroz.id, 3, 2790],
        [feijao.id, 5, 849],
      ]),
    );
  });

  it('soma 0,10 + 0,20 = 0,30 sem erro de arredondamento', async () => {
    const bala = await createProduct('Bala', 10, 10);
    const chiclete = await createProduct('Chiclete', 20, 10);

    const res = await postOrder({
      items: [
        { productId: bala.id, quantity: 1 },
        { productId: chiclete.id, quantity: 1 },
      ],
    });

    expect(res.status).toBe(201);
    expect(res.body.totalCents).toBe(30);
  });

  it('usa o preço do banco e ignora preço e total enviados pelo frontend', async () => {
    const cafe = await createProduct('Café', 1890, 10);

    const res = await postOrder({
      items: [{ productId: cafe.id, quantity: 2, priceCents: 1, unitPriceCents: 1 }],
      totalCents: 2,
    });

    expect(res.status).toBe(201);
    expect(res.body.totalCents).toBe(3780);
    expect(res.body.items[0].unitPriceCents).toBe(1890);
  });

  it('junta itens repetidos do mesmo produto em um só', async () => {
    const leite = await createProduct('Leite', 529, 10);

    const res = await postOrder({
      items: [
        { productId: leite.id, quantity: 2 },
        { productId: leite.id, quantity: 3 },
      ],
    });

    expect(res.status).toBe(201);
    expect(res.body.items).toEqual([expect.objectContaining({ productId: leite.id, quantity: 5 })]);
    expect(await stockOf(leite.id)).toBe(5);
  });
});

describe('POST /api/orders: falta de estoque', () => {
  it('recusa a compra inteira e não altera nada no banco', async () => {
    const leite = await createProduct('Leite', 529, 50);
    const pao = await createProduct('Pão de forma', 949, 1);

    const res = await postOrder({
      items: [
        { productId: leite.id, quantity: 2 }, // este tem estoque...
        { productId: pao.id, quantity: 2 }, // ...mas este não
      ],
    });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INSUFFICIENT_STOCK');
    expect(res.body.error).toContain('Pão de forma');
    expect(res.body.details).toEqual([{ productId: pao.id, productName: 'Pão de forma', available: 1, requested: 2 }]);

    // Tudo ou nada: nem o item com estoque foi baixado, e nenhuma compra foi registrada.
    expect(await stockOf(leite.id)).toBe(50);
    expect(await stockOf(pao.id)).toBe(1);
    expect(await countOrders()).toEqual({ orders: 0, items: 0 });
  });

  it('recusa produto esgotado', async () => {
    const acucar = await createProduct('Açúcar', 499, 0);

    const res = await postOrder({ items: [{ productId: acucar.id, quantity: 1 }] });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('Açúcar');
    expect(await stockOf(acucar.id)).toBe(0);
  });

  it('com compras simultâneas, vende só o que há em estoque e nunca fica negativo', async () => {
    const azeite = await createProduct('Azeite', 3990, 3);

    const responses = await Promise.all(
      Array.from({ length: 10 }, () => postOrder({ items: [{ productId: azeite.id, quantity: 1 }] })),
    );
    const statuses = responses.map((r) => r.status);

    expect(statuses.filter((s) => s === 201)).toHaveLength(3);
    expect(statuses.filter((s) => s === 409)).toHaveLength(7);
    expect(await stockOf(azeite.id)).toBe(0);
    expect(await countOrders()).toEqual({ orders: 3, items: 3 });
  });
});

describe('POST /api/orders: dados inválidos', () => {
  it.each([
    ['carrinho vazio', { items: [] }],
    ['sem a lista de itens', {}],
    ['itens que não são uma lista', { items: 'arroz' }],
    ['quantidade zero', { items: [{ productId: 1, quantity: 0 }] }],
    ['quantidade negativa', { items: [{ productId: 1, quantity: -2 }] }],
    ['quantidade decimal', { items: [{ productId: 1, quantity: 1.5 }] }],
    ['quantidade como texto', { items: [{ productId: 1, quantity: '2' }] }],
    ['sem productId', { items: [{ quantity: 1 }] }],
    ['productId acima do limite do banco', { items: [{ productId: 99_999_999_999, quantity: 1 }] }],
  ])('recusa com 400: %s', async (_caso, body) => {
    await createProduct('Arroz', 2790, 10);

    const res = await postOrder(body);

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(res.body.error).toEqual(expect.any(String));
    expect(await stockOf(1)).toBe(10);
    expect(await countOrders()).toEqual({ orders: 0, items: 0 });
  });

  it('recusa JSON malformado com 400', async () => {
    const res = await postOrder('{"items": [').set('Content-Type', 'application/json');

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_JSON');
  });

  it('recusa produto que não existe com 404, sem alterar os outros itens', async () => {
    const arroz = await createProduct('Arroz', 2790, 10);

    const res = await postOrder({
      items: [
        { productId: arroz.id, quantity: 1 },
        { productId: 999, quantity: 1 },
      ],
    });

    expect(res.status).toBe(404);
    expect(res.body.error).toContain('999');
    expect(await stockOf(arroz.id)).toBe(10);
    expect(await countOrders()).toEqual({ orders: 0, items: 0 });
  });
});
