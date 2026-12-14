import { badRequest } from '../errors/AppError';

export const PAYMENT_METHODS = ['pix', 'credito', 'debito', 'entrega_credito', 'entrega_debito', 'entrega_dinheiro'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export interface CardInfo {
  brand: string;
  last4: string;
  /** Cartão de teste que sempre é recusado (para simular uma recusa). */
  declineTest: boolean;
}

export interface PaymentInput {
  method: PaymentMethod;
  /** Só para cartão pago no site. */
  card: CardInfo | null;
  /** Só para dinheiro: quanto o cliente vai entregar (null = valor exato, sem troco). */
  cashGivenCents: number | null;
}

const MAX_INT = 2_147_483_647;
export const DECLINE_TEST_CARD = '4000000000000002';

/** Algoritmo de Luhn: o dígito verificador que todo número de cartão tem. */
function passesLuhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

function cardBrand(digits: string): string {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^(4011|4312|4389|4514|4576|5041|5066|5067|509|6277|6362|6363|650|6516|6550)/.test(digits)) return 'Elo';
  return 'Cartão';
}

/** Validade "MM/AA": mês válido e ainda não vencida. */
function expiryIsValid(expiry: string, now = new Date()): boolean {
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

/**
 * Valida o pagamento. É uma SIMULAÇÃO: nenhum valor é cobrado de verdade.
 * Do cartão, só bandeira e 4 últimos dígitos saem daqui; número completo e CVV são descartados.
 */
export function parsePaymentInput(body: unknown): PaymentInput {
  const data = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  const method = data.method as PaymentMethod;
  if (!PAYMENT_METHODS.includes(method)) {
    throw badRequest(`Forma de pagamento inválida. Use: ${PAYMENT_METHODS.join(', ')}`);
  }

  let card: CardInfo | null = null;
  if (method === 'credito' || method === 'debito') {
    const raw = typeof data.card === 'object' && data.card !== null ? (data.card as Record<string, unknown>) : {};
    const number = typeof raw.number === 'string' ? raw.number.replace(/\D/g, '') : '';
    const holder = typeof raw.holder === 'string' ? raw.holder.trim() : '';
    const expiry = typeof raw.expiry === 'string' ? raw.expiry.trim() : '';
    const cvv = typeof raw.cvv === 'string' ? raw.cvv.trim() : '';
    const errors: string[] = [];
    if (number.length < 13 || number.length > 19 || !passesLuhn(number)) errors.push('Número do cartão inválido');
    if (holder.length < 2 || holder.length > 60) errors.push('Informe o nome impresso no cartão');
    if (!expiryIsValid(expiry)) errors.push('Validade inválida ou vencida (use MM/AA)');
    if (!/^\d{3,4}$/.test(cvv)) errors.push('CVV deve ter 3 ou 4 números');
    if (errors.length > 0) throw badRequest('Dados do cartão inválidos', errors);
    card = { brand: cardBrand(number), last4: number.slice(-4), declineTest: number === DECLINE_TEST_CARD };
  }

  let cashGivenCents: number | null = null;
  if (method === 'entrega_dinheiro' && data.cashGivenCents !== undefined && data.cashGivenCents !== null) {
    const value = data.cashGivenCents;
    if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0 || value > MAX_INT) {
      throw badRequest('cashGivenCents deve ser um inteiro positivo (em centavos)');
    }
    cashGivenCents = value;
  }

  return { method, card, cashGivenCents };
}
