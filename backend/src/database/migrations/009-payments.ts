import { DataTypes, Op, type QueryInterface } from 'sequelize';

export async function up({ context: qi }: { context: QueryInterface }) {
  // Forma de pagamento: pix, credito, debito (pagos no site) ou entrega_credito, entrega_debito,
  // entrega_dinheiro (pagos na entrega/retirada). Nula nos pedidos antigos.
  await qi.addColumn('orders', 'payment_method', { type: DataTypes.STRING(20), allowNull: true });
  // 'pago' (pago no site) ou 'na_entrega' (cobrado ao entregar).
  await qi.addColumn('orders', 'payment_status', { type: DataTypes.STRING(20), allowNull: true });
  // Do cartão, só a bandeira e os 4 últimos dígitos. Número completo e CVV nunca são guardados.
  await qi.addColumn('orders', 'card_brand', { type: DataTypes.STRING(20), allowNull: true });
  await qi.addColumn('orders', 'card_last4', { type: DataTypes.STRING(4), allowNull: true });
  // Dinheiro: quanto o cliente vai entregar e o troco calculado pelo backend.
  await qi.addColumn('orders', 'cash_given_cents', { type: DataTypes.INTEGER, allowNull: true });
  await qi.addColumn('orders', 'change_cents', { type: DataTypes.INTEGER, allowNull: true });
  // Previsão de chegada (entrega) ou de ficar pronto (retirada).
  await qi.addColumn('orders', 'estimated_ready_at', { type: DataTypes.DATE, allowNull: true });

  await qi.addConstraint('orders', {
    type: 'check',
    name: 'orders_change_non_negative',
    fields: ['change_cents'],
    where: { change_cents: { [Op.gte]: 0 } },
  });
}

export async function down({ context: qi }: { context: QueryInterface }) {
  await qi.removeConstraint('orders', 'orders_change_non_negative');
  for (const column of ['estimated_ready_at', 'change_cents', 'cash_given_cents', 'card_last4', 'card_brand', 'payment_status', 'payment_method']) {
    await qi.removeColumn('orders', column);
  }
}
