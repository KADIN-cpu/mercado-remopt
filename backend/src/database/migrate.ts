// Cria as tabelas e popula o banco. Roda na subida do container, antes da API.
import { migrator, seeder } from './migrator';
import { sequelize } from './sequelize';
import { ensureAdminUser, ensureTestUser } from './testUser';

async function main() {
  await migrator.up();
  await seeder.up();
  console.log(`Conta de teste: ${(await ensureTestUser()) === 'created' ? 'criada' : 'já existia'}`);
  console.log(`Conta de admin: ${(await ensureAdminUser()) === 'created' ? 'criada' : 'já existia'}`);
  await sequelize.close();
}

main().catch((err) => {
  console.error('Falha ao preparar o banco:', err);
  process.exit(1);
});
