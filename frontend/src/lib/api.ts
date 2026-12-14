// Cliente da API do backend. Todas as chamadas são feitas pelo navegador.

export interface Product {
  id: number;
  name: string;
  priceCents: number;
  stock: number;
}

export interface OrderItem {
  productId: number;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  subtotalCents: number;
}

export interface Order {
  id: number;
  createdAt: string;
  totalCents: number;
  items: OrderItem[];
}

export interface OrderItemInput {
  productId: number;
  quantity: number;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(0, 'Não foi possível falar com o servidor. Confira se a API está rodando.');
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, body?.error ?? `Erro ${response.status}`, body?.code, body?.details);
  }
  return body as T;
}

export const api = {
  listProducts: () => request<Product[]>('/products'),
  listOrders: () => request<Order[]>('/orders'),
  // Só ids e quantidades: preço e total são calculados pelo backend.
  createOrder: (items: OrderItemInput[]) =>
    request<Order>('/orders', { method: 'POST', body: JSON.stringify({ items }) }),
};
