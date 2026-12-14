import { DataTypes, QueryTypes, type QueryInterface } from 'sequelize';
import { emailLookupHash, encryptText, normalizeEmail } from '../../services/cryptoService';

/**
 * Troca o e-mail em texto puro por e-mail criptografado + hash de busca.
 * As contas que já existem são convertidas aqui mesmo, e a coluna antiga é removida.
 */
export async function up({ context: qi }: { context: QueryInterface }) {
  await qi.addColumn('users', 'email_hash', { type: DataTypes.STRING(64), allowNull: true });
  await qi.addColumn('users', 'email_encrypted', { type: DataTypes.TEXT, allowNull: true });

  const users = await qi.sequelize.query<{ id: number; email: string }>('SELECT id, email FROM users', {
    type: QueryTypes.SELECT,
  });
  for (const { id, email } of users) {
    await qi.sequelize.query('UPDATE users SET email_hash = :hash, email_encrypted = :encrypted WHERE id = :id', {
      replacements: { id, hash: emailLookupHash(email), encrypted: encryptText(normalizeEmail(email)) },
    });
  }

  await qi.changeColumn('users', 'email_hash', { type: DataTypes.STRING(64), allowNull: false, unique: true });
  await qi.changeColumn('users', 'email_encrypted', { type: DataTypes.TEXT, allowNull: false });
  await qi.removeColumn('users', 'email');
}

export async function down() {
  throw new Error('Não é possível voltar: o e-mail em texto puro não fica mais guardado no banco.');
}
