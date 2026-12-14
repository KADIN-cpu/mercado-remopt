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

// Seeds ficam numa lista separada das migrações, mas são registrados na mesma tabela
// (schema_migrations): assim rodam uma única vez e não repovoam o banco a cada subida.
// Obs.: o Umzug reaproveita o mesmo modelo interno ("SequelizeMeta") para as duas listas,
// por isso a tabela é a mesma das migrações.
export const seeder = new Umzug({
  migrations: [{ name: '001-products', ...seedProducts }],
  context,
  storage: new SequelizeStorage({ sequelize, tableName: 'schema_migrations' }),
  logger: console,
});
