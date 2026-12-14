// Regras do frete. Tudo em centavos e metros (inteiros), como no resto do sistema.

export const SHIPPING_RULES = {
  /** Taxa fixa de toda entrega: R$ 5,00. */
  baseFeeCents: 500,
  /** Por km rodado: R$ 1,50. */
  perKmCents: 150,
  /** Compras a partir de R$ 150,00 têm frete grátis. */
  freeShippingFromCents: 15_000,
  /** Raio máximo de entrega: 20 km de rua. */
  maxDistanceMeters: 20_000,
  /** Tempo de separação do pedido antes de sair para entrega. */
  preparationMinutes: 20,
} as const;

/** Taxa de entrega para uma distância, sem considerar frete grátis. */
export function deliveryFeeCents(distanceMeters: number): number {
  const perKm = Math.round((SHIPPING_RULES.perKmCents * distanceMeters) / 1000);
  return SHIPPING_RULES.baseFeeCents + perKm;
}

/** Frete cobrado numa compra: grátis a partir do valor mínimo. */
export function shippingForOrder(feeCents: number, itemsSubtotalCents: number): number {
  return itemsSubtotalCents >= SHIPPING_RULES.freeShippingFromCents ? 0 : feeCents;
}

export function isDeliverable(distanceMeters: number): boolean {
  return distanceMeters <= SHIPPING_RULES.maxDistanceMeters;
}

/** Previsão de entrega em minutos: separação + trajeto, arredondada para cima de 5 em 5. */
export function etaMinutes(durationSeconds: number): number {
  const total = SHIPPING_RULES.preparationMinutes + durationSeconds / 60;
  return Math.ceil(total / 5) * 5;
}
