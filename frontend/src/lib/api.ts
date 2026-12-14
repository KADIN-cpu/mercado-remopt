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

export type Gender = 'feminino' | 'masculino' | 'outro' | 'nao_informar';

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  gender: Gender | null;
  email: string;
  avatarUrl: string | null;
  hasGoogle: boolean;
}

export interface RegisterInput {
  firstName: string;
  lastName: string;
  gender: Gender;
  email: string;
  password: string;
  avatar: string | null;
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
      // Envia o cookie de sessão (a API roda em outra porta).
      credentials: 'include',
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

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });

export const api = {
  listProducts: () => request<Product[]>('/products'),
  listOrders: () => request<Order[]>('/orders'),
  // Só ids e quantidades: preço e total são calculados pelo backend.
  createOrder: (items: OrderItemInput[]) => post<Order>('/orders', { items }),

  authConfig: () => request<{ googleClientId: string | null }>('/auth/config'),
  me: () => request<User>('/auth/me'),
  register: (input: RegisterInput) => post<User>('/auth/register', input),
  login: (email: string, password: string) => post<User>('/auth/login', { email, password }),
  loginWithGoogle: (credential: string) => post<User>('/auth/google', { credential }),
  logout: () => post<null>('/auth/logout'),
};
