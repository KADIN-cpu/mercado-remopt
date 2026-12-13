import { DataTypes, Op, type QueryInterface } from 'sequelize';

export async function up({ context: qi }: { context: QueryInterface }) {
  await qi.createTable('order_items', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    order_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'orders', key: 'id' },
      onDelete: 'CASCADE',
    },
    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'products', key: 'id' },
      // Um produto que já foi vendido não pode ser apagado, para não quebrar o histórico.
      onDelete: 'RESTRICT',
    },
    product_name: { type: DataTypes.STRING(120), allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    unit_price_cents: { type: DataTypes.INTEGER, allowNull: false },
  });

  await qi.addConstraint('order_items', {
    type: 'check',
    name: 'order_items_quantity_positive',
    fields: ['quantity'],
    where: { quantity: { [Op.gt]: 0 } },
  });
  await qi.addIndex('order_items', ['order_id']);
}

export async function down({ context: qi }: { context: QueryInterface }) {
  await qi.dropTable('order_items');
}
