import { SequelizeStorage, Umzug } from 'umzug';
import { sequelize } from './sequelize';
import * as createProducts from './migrations/001-create-products';
import * as createOrders from './migrations/002-create-orders';
import * as createOrderItems from './migrations/003-create-order-items';
import * as seedProducts from './seeders/001-products';

const context = sequelize.getQueryInterface();

// Lista explícita em vez de glob: funciona igual rodando com tsx (src) ou compilado (dist).
export const migrator = new Umzug({
  migrations: [
    { name: '001-create-products', ...createProducts },
    { name: '002-create-orders', ...createOrders },
    { name: '003-create-order-items', ...createOrderItems },
  ],
  context,
  storage: new SequelizeStorage({ sequelize, tableName: 'schema_migrations' }),
  logger: console,
});

// Seeds têm controle próprio, para rodarem uma única vez (e não repovoarem o banco a cada subida).
export const seeder = new Umzug({
  migrations: [{ name: '001-products', ...seedProducts }],
  context,
  storage: new SequelizeStorage({ sequelize, tableName: 'schema_seeds' }),
  logger: console,
});
