import { DataTypes, Op, type QueryInterface } from 'sequelize';

export async function up({ context: qi }: { context: QueryInterface }) {
  await qi.createTable('orders', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    total_cents: { type: DataTypes.INTEGER, allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  });

  await qi.addConstraint('orders', {
    type: 'check',
    name: 'orders_total_positive',
    fields: ['total_cents'],
    where: { total_cents: { [Op.gt]: 0 } },
  });
}

export async function down({ context: qi }: { context: QueryInterface }) {
  await qi.dropTable('orders');
}
