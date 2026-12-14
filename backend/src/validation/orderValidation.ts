import { badRequest } from '../errors/AppError';

export interface OrderItemInput {
  productId: number;
  quantity: number;
}

// Maior valor da coluna INTEGER do Postgres. Acima disso o banco daria erro (500) em vez de 400.
const MAX_INT = 2_147_483_647;

const isPositiveInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= MAX_INT;

/**
 * Valida o corpo de POST /api/orders: { items: [{ productId, quantity }] }.
 * Só aceita id e quantidade: preço e total enviados pelo frontend são ignorados.
 * Itens repetidos do mesmo produto são somados em um só.
 */
export function parseOrderInput(body: unknown): OrderItemInput[] {
  if (typeof body !== 'object' || body === null || !('items' in body) || !Array.isArray(body.items)) {
    throw badRequest('O corpo deve ter o formato { "items": [{ "productId": 1, "quantity": 2 }] }');
  }

  const items: unknown[] = body.items;
  if (items.length === 0) {
    throw badRequest('O carrinho está vazio');
  }

  const errors: string[] = [];
  const quantities = new Map<number, number>();

  items.forEach((item, index) => {
    const position = `Item ${index + 1}`;
    if (typeof item !== 'object' || item === null) {
      errors.push(`${position}: formato inválido`);
      return;
    }

    const { productId, quantity } = item as Record<string, unknown>;
    if (!isPositiveInteger(productId)) {
      errors.push(`${position}: productId deve ser um número inteiro positivo`);
    }
    if (!isPositiveInteger(quantity)) {
      errors.push(`${position}: quantity deve ser um número inteiro maior que zero`);
    }
    if (isPositiveInteger(productId) && isPositiveInteger(quantity)) {
      quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
    }
  });

  if (errors.length > 0) {
    throw badRequest('Dados da compra inválidos', errors);
  }

  return [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
}
