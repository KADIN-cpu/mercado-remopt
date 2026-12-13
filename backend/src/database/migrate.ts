// Cria as tabelas e popula o banco. Roda na subida do container, antes da API.
import { migrator, seeder } from './migrator';
import { sequelize } from './sequelize';

async function main() {
  await migrator.up();
  await seeder.up();
  await sequelize.close();
}

main().catch((err) => {
  console.error('Falha ao preparar o banco:', err);
  process.exit(1);
});
