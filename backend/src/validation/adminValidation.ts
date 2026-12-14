import { badRequest } from '../errors/AppError';
import type { ShippingRules } from '../services/shippingRules';

const MAX_INT = 2_147_483_647;
const isInt = (v: unknown, min: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= MAX_INT;

export interface ProductInput {
  name: string;
  priceCents: number;
  stock: number;
}

const asObject = (body: unknown): Record<string, unknown> =>
  typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};

/** Produto novo: nome, preço (centavos, > 0) e estoque (>= 0), todos obrigatórios. */
export function parseNewProduct(body: unknown): ProductInput {
  const data = asObject(body);
  const errors: string[] = [];
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  if (name.length < 1 || name.length > 120) errors.push('Nome é obrigatório (até 120 caracteres)');
  if (!isInt(data.priceCents, 1)) errors.push('priceCents deve ser um inteiro maior que zero (centavos)');
  if (!isInt(data.stock, 0)) errors.push('stock deve ser um inteiro maior ou igual a zero');
  if (errors.length > 0) throw badRequest('Dados do produto inválidos', errors);
  return { name, priceCents: data.priceCents as number, stock: data.stock as number };
}

/** Edição: só os campos enviados mudam, com as mesmas regras do cadastro. */
export function parseProductUpdate(body: unknown): Partial<ProductInput> {
  const data = asObject(body);
  const errors: string[] = [];
  const update: Partial<ProductInput> = {};

  if (data.name !== undefined) {
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    if (name.length < 1 || name.length > 120) errors.push('Nome é obrigatório (até 120 caracteres)');
    else update.name = name;
  }
  if (data.priceCents !== undefined) {
    if (!isInt(data.priceCents, 1)) errors.push('priceCents deve ser um inteiro maior que zero (centavos)');
    else update.priceCents = data.priceCents;
  }
  if (data.stock !== undefined) {
    if (!isInt(data.stock, 0)) errors.push('stock deve ser um inteiro maior ou igual a zero');
    else update.stock = data.stock;
  }
  if (errors.length > 0) throw badRequest('Dados do produto inválidos', errors);
  if (Object.keys(update).length === 0) throw badRequest('Nada para alterar: envie name, priceCents ou stock');
  return update;
}

const RULE_FIELDS: Array<[keyof ShippingRules, string]> = [
  ['baseFeeCents', 'Taxa fixa'],
  ['perKmCents', 'Valor por km'],
  ['freeShippingFromCents', 'Frete grátis a partir de'],
  ['maxDistanceMeters', 'Raio de entrega'],
  ['preparationMinutes', 'Tempo de separação'],
];

/** Regras do frete: todos os campos, inteiros e não negativos. */
export function parseShippingRules(body: unknown): ShippingRules {
  const data = asObject(body);
  const errors = RULE_FIELDS.filter(([field]) => !isInt(data[field], 0)).map(
    ([field, label]) => `${label} (${field}) deve ser um inteiro maior ou igual a zero`,
  );
  if (errors.length > 0) throw badRequest('Regras de frete inválidas', errors);
  return Object.fromEntries(RULE_FIELDS.map(([field]) => [field, data[field]])) as unknown as ShippingRules;
}
