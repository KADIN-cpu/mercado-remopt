// Roda uma vez antes de todos os testes: cria o banco de testes (se preciso) e as tabelas.
import { Client } from 'pg';
import { migrator } from '../src/database/migrator';
import { sequelize } from '../src/database/sequelize';

export default async function setup() {
  const url = new URL(process.env.DATABASE_URL ?? '');
  const dbName = url.pathname.slice(1);

  // Proteção: os testes apagam dados, então nunca rodam fora de um banco *_test.
  if (!dbName.endsWith('_test')) {
    throw new Error(`Os testes só rodam em um banco terminado em "_test" (recebido: "${dbName}")`);
  }

  await createDatabaseIfMissing(url, dbName);

  // Só as tabelas, sem o seed: cada teste cria os produtos de que precisa.
  await migrator.up();
  await sequelize.close();
}

async function createDatabaseIfMissing(url: URL, dbName: string) {
  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';

  const client = new Client({ connectionString: adminUrl.toString() });
  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (rowCount === 0) {
      await client.query(`CREATE DATABASE "${dbName}"`);
    }
  } finally {
    await client.end();
  }
}
