import { DataTypes, fn, type QueryInterface } from 'sequelize';

export async function up({ context: qi }: { context: QueryInterface }) {
  await qi.createTable('users', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    first_name: { type: DataTypes.STRING(60), allowNull: false },
    last_name: { type: DataTypes.STRING(60), allowNull: false },
    // Opcional: quem entra pelo Google não informa gênero.
    gender: { type: DataTypes.STRING(20), allowNull: true },
    // Sempre guardado em minúsculas, para "Ana@x.com" e "ana@x.com" serem a mesma conta.
    email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
    // Nulo para quem só entra com o Google.
    password_hash: { type: DataTypes.STRING(200), allowNull: true },
    google_id: { type: DataTypes.STRING(64), allowNull: true, unique: true },
    // Foto de perfil: data URL (enviada no cadastro) ou URL da foto do Google.
    avatar_url: { type: DataTypes.TEXT, allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: fn('NOW') },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: fn('NOW') },
  });
}

export async function down({ context: qi }: { context: QueryInterface }) {
  await qi.dropTable('users');
}
