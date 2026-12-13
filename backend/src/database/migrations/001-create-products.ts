import { DataTypes, Op, type QueryInterface } from 'sequelize';

export async function up({ context: qi }: { context: QueryInterface }) {
  await qi.createTable('products', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    price_cents: { type: DataTypes.INTEGER, allowNull: false },
    stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  });

  // Última linha de defesa: o banco recusa estoque negativo e preço não positivo,
  // mesmo que algum código da aplicação falhe.
  await qi.addConstraint('products', {
    type: 'check',
    name: 'products_stock_non_negative',
    fields: ['stock'],
    where: { stock: { [Op.gte]: 0 } },
  });
  await qi.addConstraint('products', {
    type: 'check',
    name: 'products_price_positive',
    fields: ['price_cents'],
    where: { price_cents: { [Op.gt]: 0 } },
  });
}

export async function down({ context: qi }: { context: QueryInterface }) {
  await qi.dropTable('products');
}
