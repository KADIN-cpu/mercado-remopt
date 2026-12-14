import type { Order, PaymentMethod } from './api';

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  pix: 'Pix',
  credito: 'Cartão de crédito',
  debito: 'Cartão de débito',
  entrega_credito: 'Crédito na entrega',
  entrega_debito: 'Débito na entrega',
  entrega_dinheiro: 'Dinheiro na entrega',
};

/** Resumo curto do pagamento para listas (histórico e painel). */
export function paymentLine(order: Order): string | null {
  const p = order.payment;
  if (!p) return null;
  const label = PAYMENT_LABELS[p.method];
  if (p.method === 'credito' || p.method === 'debito') return `${label} ${p.cardBrand} final ${p.cardLast4} · pago`;
  if (p.method === 'pix') return 'Pix · pago';
  if (p.method === 'entrega_dinheiro') {
    return p.changeCents !== null && p.cashGivenCents !== null
      ? `${label} · troco de R$ ${(p.changeCents / 100).toFixed(2).replace('.', ',')} para R$ ${(p.cashGivenCents / 100).toFixed(2).replace('.', ',')}`
      : `${label} · sem troco`;
  }
  return `${label} · cobrar na maquininha`;
}

export const isPayOnDelivery = (method: PaymentMethod) => method.startsWith('entrega_');

/** "4111111111111111" → "4111 1111 1111 1111" enquanto a pessoa digita. */
export const formatCardNumber = (value: string) =>
  value.replace(/\D/g, '').slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');

/** "1230" → "12/30". */
export const formatExpiry = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

/**
 * Conteúdo do QR Code de SIMULAÇÃO. De propósito NÃO segue o padrão Pix (BR Code):
 * um app de banco não consegue pagar com ele, então não há risco de alguém pagar de verdade.
 */
export const simulatedPixPayload = (totalCents: number, reference: string) =>
  `SIMULACAO PIX MERCADINHO - NAO PAGUE - VALOR R$ ${(totalCents / 100).toFixed(2).replace('.', ',')} - REF ${reference}`;
