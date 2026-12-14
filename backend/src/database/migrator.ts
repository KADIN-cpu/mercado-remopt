import { SequelizeStorage, Umzug } from 'umzug';
import { sequelize } from './sequelize';
import * as createProducts from './migrations/001-create-products';
import * as createOrders from './migrations/002-create-orders';
import * as createOrderItems from './migrations/003-create-order-items';
import * as createUsers from './migrations/004-create-users';
import * as createSessions from './migrations/005-create-sessions';
import * as addDelivery from './migrations/006-add-delivery';
import * as admin from './migrations/007-admin';
import * as encryptEmails from './migrations/008-encrypt-emails';
import * as payments from './migrations/009-payments';
import * as seedProducts from './seeders/001-products';

const context = sequelize.getQueryInterface();

// Lista explícita em vez de glob: funciona igual rodando com tsx (src) ou compilado (dist).
export const migrator = new Umzug({
  migrations: [
    { name: '001-create-products', ...createProducts },
    { name: '002-create-orders', ...createOrders },
    { name: '003-create-order-items', ...createOrderItems },
    { name: '004-create-users', ...createUsers },
    { name: '005-create-sessions', ...createSessions },
    { name: '006-add-delivery', ...addDelivery },
    { name: '007-admin', ...admin },
    { name: '008-encrypt-emails', ...encryptEmails },
    { name: '009-payments', ...payments },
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
