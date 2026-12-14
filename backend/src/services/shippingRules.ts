// Regras do frete. Tudo em centavos e metros (inteiros), como no resto do sistema.
// Os valores vêm do banco (editáveis no painel de administração); sem nada salvo, valem os padrões.
import { ShippingSettings } from '../models/ShippingSettings';

export interface ShippingRules {
  /** Taxa fixa de toda entrega. */
  baseFeeCents: number;
  /** Valor por km rodado. */
  perKmCents: number;
  /** Compras a partir deste valor têm frete grátis. */
  freeShippingFromCents: number;
  /** Raio máximo de entrega, em metros de rua. */
  maxDistanceMeters: number;
  /** Tempo de separação do pedido antes de sair para entrega. */
  preparationMinutes: number;
}

export const DEFAULT_SHIPPING_RULES: ShippingRules = {
  baseFeeCents: 500, // R$ 5,00
  perKmCents: 150, // R$ 1,50 por km
  freeShippingFromCents: 15_000, // R$ 150,00
  maxDistanceMeters: 20_000, // 20 km
  preparationMinutes: 20,
};

/** Regras em vigor: as salvas no painel ou, se não houver, as padrão. */
export async function getShippingRules(): Promise<ShippingRules> {
  const saved = await ShippingSettings.findByPk(1);
  if (!saved) return { ...DEFAULT_SHIPPING_RULES };
  const { baseFeeCents, perKmCents, freeShippingFromCents, maxDistanceMeters, preparationMinutes } = saved;
  return { baseFeeCents, perKmCents, freeShippingFromCents, maxDistanceMeters, preparationMinutes };
}

export async function saveShippingRules(rules: ShippingRules): Promise<ShippingRules> {
  await ShippingSettings.upsert({ id: 1, ...rules });
  return getShippingRules();
}

/** Taxa de entrega para uma distância, sem considerar frete grátis. */
export function deliveryFeeCents(distanceMeters: number, rules: ShippingRules = DEFAULT_SHIPPING_RULES): number {
  const perKm = Math.round((rules.perKmCents * distanceMeters) / 1000);
  return rules.baseFeeCents + perKm;
}

/** Frete cobrado numa compra: grátis a partir do valor mínimo. */
export function shippingForOrder(
  feeCents: number,
  itemsSubtotalCents: number,
  freeShippingFromCents: number = DEFAULT_SHIPPING_RULES.freeShippingFromCents,
): number {
  return itemsSubtotalCents >= freeShippingFromCents ? 0 : feeCents;
}

export function isDeliverable(distanceMeters: number, rules: ShippingRules = DEFAULT_SHIPPING_RULES): boolean {
  return distanceMeters <= rules.maxDistanceMeters;
}

/** Previsão de entrega em minutos: separação + trajeto, arredondada para cima de 5 em 5. */
export function etaMinutes(durationSeconds: number, rules: ShippingRules = DEFAULT_SHIPPING_RULES): number {
  const total = rules.preparationMinutes + durationSeconds / 60;
  return Math.ceil(total / 5) * 5;
}
