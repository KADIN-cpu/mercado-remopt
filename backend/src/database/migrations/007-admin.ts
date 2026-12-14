import { DataTypes, Op, fn, type QueryInterface } from 'sequelize';

export async function up({ context: qi }: { context: QueryInterface }) {
  // Papel do usuário: cliente (padrão) ou admin (acessa o painel).
  await qi.addColumn('users', 'role', { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'cliente' });

  // Quando o admin confirmou que viu o pedido. Nulo = pedido novo, ainda não confirmado.
  await qi.addColumn('orders', 'acknowledged_at', { type: DataTypes.DATE, allowNull: true });
  // Pedidos que já existiam não devem aparecer como "atrasados" no painel.
  await qi.sequelize.query('UPDATE orders SET acknowledged_at = created_at');
  await qi.addIndex('orders', ['acknowledged_at']);

  // Regras do frete editáveis pelo painel. Uma linha só (id = 1).
  await qi.createTable('shipping_settings', {
    id: { type: DataTypes.INTEGER, primaryKey: true },
    base_fee_cents: { type: DataTypes.INTEGER, allowNull: false },
    per_km_cents: { type: DataTypes.INTEGER, allowNull: false },
    free_shipping_from_cents: { type: DataTypes.INTEGER, allowNull: false },
    max_distance_meters: { type: DataTypes.INTEGER, allowNull: false },
    preparation_minutes: { type: DataTypes.INTEGER, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: fn('NOW') },
  });
  for (const field of ['base_fee_cents', 'per_km_cents', 'free_shipping_from_cents', 'max_distance_meters', 'preparation_minutes']) {
    await qi.addConstraint('shipping_settings', {
      type: 'check',
      name: `shipping_settings_${field}_non_negative`,
      fields: [field],
      where: { [field]: { [Op.gte]: 0 } },
    });
  }
}

export async function down({ context: qi }: { context: QueryInterface }) {
  await qi.dropTable('shipping_settings');
  await qi.removeIndex('orders', ['acknowledged_at']);
  await qi.removeColumn('orders', 'acknowledged_at');
  await qi.removeColumn('users', 'role');
}
