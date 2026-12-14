import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
} from 'sequelize';
import { sequelize } from '../database/sequelize';
import type { OrderItem } from './OrderItem';

export type DeliveryType = 'retirada' | 'entrega';
export type PaymentStatus = 'pago' | 'na_entrega';

export class Order extends Model<InferAttributes<Order>, InferCreationAttributes<Order>> {
  declare id: CreationOptional<number>;
  /** Total em centavos (itens + frete), calculado no backend. */
  declare totalCents: number;
  declare deliveryType: CreationOptional<DeliveryType>;
  /** Frete cobrado, em centavos (0 na retirada ou com frete grátis). */
  declare shippingCents: CreationOptional<number>;
  declare deliveryAddress: CreationOptional<string | null>;
  declare deliveryDistanceM: CreationOptional<number | null>;
  /** Quando o admin confirmou que viu o pedido (nulo = pedido novo). */
  declare acknowledgedAt: CreationOptional<Date | null>;
  /** Forma de pagamento (nula nos pedidos feitos antes dos pagamentos existirem). */
  declare paymentMethod: CreationOptional<string | null>;
  declare paymentStatus: CreationOptional<PaymentStatus | null>;
  /** Do cartão, só bandeira e 4 últimos dígitos. */
  declare cardBrand: CreationOptional<string | null>;
  declare cardLast4: CreationOptional<string | null>;
  /** Dinheiro na entrega: quanto o cliente vai pagar e o troco. */
  declare cashGivenCents: CreationOptional<number | null>;
  declare changeCents: CreationOptional<number | null>;
  /** Previsão de chegada (entrega) ou de ficar pronto (retirada). */
  declare estimatedReadyAt: CreationOptional<Date | null>;
  /** Data da compra. */
  declare createdAt: CreationOptional<Date>;

  declare items?: NonAttribute<OrderItem[]>;
}

Order.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    totalCents: { type: DataTypes.INTEGER, allowNull: false },
    deliveryType: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'retirada' },
    shippingCents: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    deliveryAddress: { type: DataTypes.TEXT, allowNull: true },
    deliveryDistanceM: { type: DataTypes.INTEGER, allowNull: true, field: 'delivery_distance_m' },
    acknowledgedAt: { type: DataTypes.DATE, allowNull: true },
    paymentMethod: { type: DataTypes.STRING(20), allowNull: true },
    paymentStatus: { type: DataTypes.STRING(20), allowNull: true },
    cardBrand: { type: DataTypes.STRING(20), allowNull: true },
    cardLast4: { type: DataTypes.STRING(4), allowNull: true, field: 'card_last4' },
    cashGivenCents: { type: DataTypes.INTEGER, allowNull: true },
    changeCents: { type: DataTypes.INTEGER, allowNull: true },
    estimatedReadyAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
  },
  // Compras não são editadas depois de criadas, então não há updated_at.
  { sequelize, tableName: 'orders', underscored: true, updatedAt: false },
);
