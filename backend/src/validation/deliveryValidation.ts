import { badRequest } from '../errors/AppError';

export interface DeliveryInput {
  cep: string; // 8 dígitos
  number: string;
  complement: string;
}

/** Aceita "01310-100" ou "01310100" e devolve só os 8 dígitos. */
export function parseCep(value: unknown): string {
  const digits = typeof value === 'string' ? value.replace(/\D/g, '') : '';
  if (digits.length !== 8) throw badRequest('CEP inválido: informe os 8 números');
  return digits;
}

/** Valida { cep, number, complement? } do endereço de entrega. */
export function parseDeliveryInput(body: unknown): DeliveryInput {
  const data = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  const cep = parseCep(data.cep);
  const number = typeof data.number === 'string' ? data.number.trim() : '';
  const complement = typeof data.complement === 'string' ? data.complement.trim() : '';

  if (!number || number.length > 10) throw badRequest('Informe o número do endereço (até 10 caracteres)');
  if (complement.length > 60) throw badRequest('Complemento muito longo (até 60 caracteres)');
  return { cep, number, complement };
}
