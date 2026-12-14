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
    createdAt: DataTypes.DATE,
  },
  // Compras não são editadas depois de criadas, então não há updated_at.
  { sequelize, tableName: 'orders', underscored: true, updatedAt: false },
);
