import {
  DataTypes,
  Model,
  type CreationOptional,
  type ForeignKey,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
} from 'sequelize';
import { sequelize } from '../database/sequelize';
import type { User } from './User';

export class Session extends Model<InferAttributes<Session>, InferCreationAttributes<Session>> {
  /** Hash SHA-256 do token que vai no cookie. */
  declare id: string;
  declare userId: ForeignKey<User['id']>;
  declare expiresAt: Date;
  declare createdAt: CreationOptional<Date>;

  declare user?: NonAttribute<User>;
}

Session.init(
  {
    id: { type: DataTypes.STRING(64), primaryKey: true },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
    createdAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'sessions', underscored: true, updatedAt: false },
);
