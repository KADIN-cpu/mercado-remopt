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

export type DeliveryType = 'retirada' | 'entrega';

export interface Order {
  id: number;
  createdAt: string;
  /** Soma dos itens, sem frete. */
  itemsSubtotalCents: number;
  shippingCents: number;
  /** Itens + frete. */
  totalCents: number;
  delivery: { type: DeliveryType; address: string | null; distanceMeters: number | null };
  /** Quando o admin confirmou o pedido (nulo = novo, aguardando). */
  acknowledgedAt: string | null;
  /** Nulo nos pedidos feitos antes de existir pagamento. */
  payment: {
    method: PaymentMethod;
    status: 'pago' | 'na_entrega' | null;
    cardBrand: string | null;
    cardLast4: string | null;
    cashGivenCents: number | null;
    changeCents: number | null;
  } | null;
  /** Previsão de chegada (entrega) ou de ficar pronto (retirada). */
  estimatedReadyAt: string | null;
  items: OrderItem[];
}

export interface CepAddress {
  cep: string;
  street: string;
  neighborhood: string;
  city: string;
  state: string;
}

export interface SavedAddress extends CepAddress {
  number: string;
  complement: string;
}

export interface DeliveryInput {
  cep: string;
  number: string;
  complement: string;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface ShippingQuote {
  address: SavedAddress;
  formattedAddress: string;
  location: LatLng;
  store: { name: string; address: string; location: LatLng };
  distanceMeters: number;
  etaMinutes: number;
  deliverable: boolean;
  feeCents: number;
  freeShippingFromCents: number;
  maxDistanceMeters: number;
  source: 'google' | 'estimate';
}

export type PaymentMethod = 'pix' | 'credito' | 'debito' | 'entrega_credito' | 'entrega_debito' | 'entrega_dinheiro';

export interface PaymentInput {
  method: PaymentMethod;
  card?: { number: string; holder: string; expiry: string; cvv: string };
  cashGivenCents?: number;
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
  address: SavedAddress | null;
  role: 'cliente' | 'admin';
}

export interface RegisterInput {
  firstName: string;
  lastName: string;
  gender: Gender;
  email: string;
  password: string;
  avatar: string | null;
}

export interface ShippingRules {
  baseFeeCents: number;
  perKmCents: number;
  freeShippingFromCents: number;
  maxDistanceMeters: number;
  preparationMinutes: number;
}

export interface Dashboard {
  orders: { total: number; today: number; pending: number; overdue: number };
  revenue: { totalCents: number; todayCents: number };
  products: { total: number; outOfStock: number; lowStock: Product[] };
  ackDeadlineMinutes: number;
}

export interface ProductInput {
  name: string;
  priceCents: number;
  stock: number;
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
  // Sem "delivery" é retirada na loja. O frete é recalculado pelo backend.
  createOrder: (items: OrderItemInput[], delivery?: DeliveryInput, payment?: PaymentInput) =>
    post<Order>('/orders', { items, delivery, payment }),
  getOrder: (id: number) => request<Order>(`/orders/${id}`),
  shippingRules: () => request<ShippingRules>('/shipping/rules'),

  lookupCep: (cep: string) => request<CepAddress>(`/shipping/cep/${cep}`),
  quoteShipping: (input: DeliveryInput) => post<ShippingQuote>('/shipping/quote', input),
  saveAddress: (input: DeliveryInput) =>
    request<User>('/auth/address', { method: 'PUT', body: JSON.stringify(input) }),

  authConfig: () => request<{ googleClientId: string | null }>('/auth/config'),
  me: () => request<User>('/auth/me'),
  register: (input: RegisterInput) => post<User>('/auth/register', input),
  login: (email: string, password: string) => post<User>('/auth/login', { email, password }),
  loginWithGoogle: (credential: string) => post<User>('/auth/google', { credential }),
  logout: () => post<null>('/auth/logout'),

  admin: {
    dashboard: () => request<Dashboard>('/admin/dashboard'),
    orders: () => request<Order[]>('/admin/orders'),
    acknowledge: (id: number) => post<Order>(`/admin/orders/${id}/acknowledge`),
    createProduct: (input: ProductInput) => post<Product>('/admin/products', input),
    updateProduct: (id: number, changes: Partial<ProductInput>) =>
      request<Product>(`/admin/products/${id}`, { method: 'PATCH', body: JSON.stringify(changes) }),
    shippingRules: () => request<ShippingRules>('/admin/shipping-rules'),
    saveShippingRules: (rules: ShippingRules) =>
      request<ShippingRules>('/admin/shipping-rules', { method: 'PUT', body: JSON.stringify(rules) }),
  },
};
