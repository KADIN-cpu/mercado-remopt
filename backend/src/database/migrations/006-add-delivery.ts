import { DataTypes, Op, type QueryInterface } from 'sequelize';

export async function up({ context: qi }: { context: QueryInterface }) {
  // Pedido: retirada na loja (padrão, frete 0) ou entrega, com endereço e distância guardados.
  await qi.addColumn('orders', 'delivery_type', {
    type: DataTypes.STRING(10),
    allowNull: false,
    defaultValue: 'retirada',
  });
  await qi.addColumn('orders', 'shipping_cents', { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 });
  await qi.addColumn('orders', 'delivery_address', { type: DataTypes.TEXT, allowNull: true });
  await qi.addColumn('orders', 'delivery_distance_m', { type: DataTypes.INTEGER, allowNull: true });
  await qi.addConstraint('orders', {
    type: 'check',
    name: 'orders_shipping_non_negative',
    fields: ['shipping_cents'],
    where: { shipping_cents: { [Op.gte]: 0 } },
  });

  // Endereço salvo na conta (CEP, rua, número, complemento, bairro, cidade, UF).
  await qi.addColumn('users', 'address', { type: DataTypes.JSONB, allowNull: true });
}

export async function down({ context: qi }: { context: QueryInterface }) {
  await qi.removeColumn('users', 'address');
  await qi.removeConstraint('orders', 'orders_shipping_non_negative');
  for (const column of ['delivery_distance_m', 'delivery_address', 'shipping_cents', 'delivery_type']) {
    await qi.removeColumn('orders', column);
  }
}
