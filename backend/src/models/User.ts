import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize';
import { sequelize } from '../database/sequelize';

/** Endereço salvo na conta (o CEP vai só com dígitos). */
export interface SavedAddress {
  cep: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
}

export const GENDERS = ['feminino', 'masculino', 'outro', 'nao_informar'] as const;
export type Gender = (typeof GENDERS)[number];
export type Role = 'cliente' | 'admin';

export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: CreationOptional<number>;
  declare firstName: string;
  declare lastName: string;
  declare gender: Gender | null;
  declare email: string;
  declare passwordHash: string | null;
  declare googleId: string | null;
  declare avatarUrl: string | null;
  declare address: CreationOptional<SavedAddress | null>;
  /** 'admin' acessa o painel de administração. */
  declare role: CreationOptional<Role>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

User.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    firstName: { type: DataTypes.STRING(60), allowNull: false },
    lastName: { type: DataTypes.STRING(60), allowNull: false },
    gender: { type: DataTypes.STRING(20), allowNull: true },
    email: { type: DataTypes.STRING(254), allowNull: false },
    passwordHash: { type: DataTypes.STRING(200), allowNull: true },
    googleId: { type: DataTypes.STRING(64), allowNull: true },
    avatarUrl: { type: DataTypes.TEXT, allowNull: true },
    address: { type: DataTypes.JSONB, allowNull: true },
    role: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'cliente' },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: 'users', underscored: true },
);
