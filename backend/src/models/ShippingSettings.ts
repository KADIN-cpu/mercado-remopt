import { DataTypes, Model, type InferAttributes, type InferCreationAttributes } from 'sequelize';
import { sequelize } from '../database/sequelize';

/** Regras do frete salvas pelo painel de administração (uma linha só, id = 1). */
export class ShippingSettings extends Model<InferAttributes<ShippingSettings>, InferCreationAttributes<ShippingSettings>> {
  declare id: number;
  declare baseFeeCents: number;
  declare perKmCents: number;
  declare freeShippingFromCents: number;
  declare maxDistanceMeters: number;
  declare preparationMinutes: number;
}

ShippingSettings.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true },
    baseFeeCents: { type: DataTypes.INTEGER, allowNull: false },
    perKmCents: { type: DataTypes.INTEGER, allowNull: false },
    freeShippingFromCents: { type: DataTypes.INTEGER, allowNull: false },
    maxDistanceMeters: { type: DataTypes.INTEGER, allowNull: false },
    preparationMinutes: { type: DataTypes.INTEGER, allowNull: false },
  },
  { sequelize, tableName: 'shipping_settings', underscored: true, createdAt: false },
);
