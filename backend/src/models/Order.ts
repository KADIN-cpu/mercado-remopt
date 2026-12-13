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

export class Order extends Model<InferAttributes<Order>, InferCreationAttributes<Order>> {
  declare id: CreationOptional<number>;
  /** Total em centavos, calculado no backend. */
  declare totalCents: number;
  /** Data da compra. */
  declare createdAt: CreationOptional<Date>;

  declare items?: NonAttribute<OrderItem[]>;
}

Order.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    totalCents: { type: DataTypes.INTEGER, allowNull: false },
    createdAt: DataTypes.DATE,
  },
  // Compras não são editadas depois de criadas, então não há updated_at.
  { sequelize, tableName: 'orders', underscored: true, updatedAt: false },
);
