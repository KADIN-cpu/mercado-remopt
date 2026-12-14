import { DataTypes, fn, type QueryInterface } from 'sequelize';

export async function up({ context: qi }: { context: QueryInterface }) {
  await qi.createTable('sessions', {
    // Hash SHA-256 do token do cookie. O token em si nunca é guardado no banco.
    id: { type: DataTypes.STRING(64), primaryKey: true },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'users', key: 'id' },
      onDelete: 'CASCADE',
    },
    expires_at: { type: DataTypes.DATE, allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: fn('NOW') },
  });
  await qi.addIndex('sessions', ['user_id']);
}

export async function down({ context: qi }: { context: QueryInterface }) {
  await qi.dropTable('sessions');
}
