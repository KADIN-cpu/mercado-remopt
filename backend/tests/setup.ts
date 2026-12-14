// Roda em cada arquivo de teste: limpa o banco antes de cada teste e fecha a conexão no fim.
import { afterAll, beforeEach } from 'vitest';
import { sequelize } from '../src/database/sequelize';

beforeEach(async () => {
  await sequelize.query('TRUNCATE order_items, orders, products, sessions, users, shipping_settings RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await sequelize.close();
});
