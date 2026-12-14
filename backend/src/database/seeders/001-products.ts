import type { QueryInterface } from 'sequelize';

// Preços em centavos. Cada produto tem um estoque diferente, e um deles está esgotado (stock 0).
// Inclui itens baratos (R$ 0,10 e R$ 0,20) para conferir que não há erro de arredondamento.
const products = [
  { name: 'Arroz branco 5 kg', price_cents: 2790, stock: 20 },
  { name: 'Feijão carioca 1 kg', price_cents: 849, stock: 35 },
  { name: 'Café torrado 500 g', price_cents: 1890, stock: 12 },
  { name: 'Leite integral 1 L', price_cents: 529, stock: 50 },
  { name: 'Açúcar refinado 1 kg', price_cents: 499, stock: 0 },
  { name: 'Óleo de soja 900 ml', price_cents: 749, stock: 8 },
  { name: 'Macarrão espaguete 500 g', price_cents: 479, stock: 25 },
  { name: 'Azeite extra virgem 500 ml', price_cents: 3990, stock: 3 },
  { name: 'Sabão em pó 1 kg', price_cents: 1590, stock: 5 },
  { name: 'Pão de forma 400 g', price_cents: 949, stock: 1 },
  { name: 'Bala de goma', price_cents: 10, stock: 100 },
  { name: 'Chiclete', price_cents: 20, stock: 80 },
];

export async function up({ context: qi }: { context: QueryInterface }) {
  await qi.bulkInsert('products', products);
}

export async function down({ context: qi }: { context: QueryInterface }) {
  await qi.bulkDelete('products', { name: products.map((p) => p.name) });
}
