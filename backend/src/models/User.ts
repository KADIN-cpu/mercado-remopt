import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize';
import { sequelize } from '../database/sequelize';
import { decryptText, emailLookupHash, encryptText, normalizeEmail } from '../services/cryptoService';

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
  /**
   * E-mail em texto, só na memória (campo virtual): ao gravar, vira email_encrypted
   * (AES-256-GCM) + email_hash (HMAC, para busca). O banco nunca guarda o e-mail aberto.
   */
  declare email: string;
  declare emailHash: CreationOptional<string>;
  declare emailEncrypted: CreationOptional<string>;
  declare passwordHash: string | null;
  declare googleId: string | null;
  declare avatarUrl: string | null;
  declare address: CreationOptional<SavedAddress | null>;
  /** 'admin' acessa o painel de administração. */
  declare role: CreationOptional<Role>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  /** Busca a conta pelo e-mail usando o hash de busca (sem descriptografar nada). */
  static findByEmail(email: string) {
    return User.findOne({ where: { emailHash: emailLookupHash(email) } });
  }
}

User.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    firstName: { type: DataTypes.STRING(60), allowNull: false },
    lastName: { type: DataTypes.STRING(60), allowNull: false },
    gender: { type: DataTypes.STRING(20), allowNull: true },
    email: {
      type: DataTypes.VIRTUAL,
      get(this: User) {
        const encrypted = this.getDataValue('emailEncrypted');
        return encrypted ? decryptText(encrypted) : '';
      },
      set(this: User, value: string) {
        const email = normalizeEmail(value);
        this.setDataValue('emailHash', emailLookupHash(email));
        this.setDataValue('emailEncrypted', encryptText(email));
      },
    },
    emailHash: { type: DataTypes.STRING(64), allowNull: false },
    emailEncrypted: { type: DataTypes.TEXT, allowNull: false },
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
