import { env } from '../config/env';
import { AppError } from '../errors/AppError';
import type { DeliveryInput } from '../validation/deliveryValidation';
import { lookupCep } from './geo/cepProvider';
import { geocode } from './geo/geocoder';
import { routeBetween } from './geo/router';
import type { CepAddress, LatLng } from './geo/types';
import { deliveryFeeCents, etaMinutes, getShippingRules, isDeliverable } from './shippingRules';

export interface DeliveryAddress extends CepAddress {
  number: string;
  complement: string;
}

export interface ShippingQuote {
  address: DeliveryAddress;
  /** Endereço em uma linha, como vai no pedido. */
  formattedAddress: string;
  location: LatLng;
  store: { name: string; address: string; location: LatLng };
  distanceMeters: number;
  etaMinutes: number;
  deliverable: boolean;
  /** Taxa de entrega antes do frete grátis. O valor final é decidido na compra, com o subtotal real. */
  feeCents: number;
  freeShippingFromCents: number;
  maxDistanceMeters: number;
  source: 'google' | 'estimate';
}

export function formatAddress(a: DeliveryAddress): string {
  const cep = `${a.cep.slice(0, 5)}-${a.cep.slice(5)}`;
  const complement = a.complement ? ` (${a.complement})` : '';
  return `${a.street}, ${a.number}${complement} - ${a.neighborhood}, ${a.city}/${a.state} - CEP ${cep}`;
}

/**
 * Calcula o frete de um endereço: CEP → endereço (ViaCEP) → coordenadas (geocoder)
 * → distância e tempo a partir da loja (rota) → taxa pelas regras de frete.
 */
export async function quoteShipping(input: DeliveryInput): Promise<ShippingQuote> {
  const cepAddress = await lookupCep(input.cep);
  const address: DeliveryAddress = { ...cepAddress, number: input.number, complement: input.complement };

  const location = await geocode({ ...address, cep: input.cep });
  if (!location) {
    throw new AppError(422, 'Não conseguimos localizar este endereço no mapa. Confira o CEP e o número.', 'ADDRESS_NOT_FOUND');
  }

  const store = { name: env.store.name, address: env.store.address, location: { lat: env.store.lat, lng: env.store.lng } };
  const route = await routeBetween(store.location, location);
  const rules = await getShippingRules();

  return {
    address,
    formattedAddress: formatAddress(address),
    location,
    store,
    distanceMeters: route.distanceMeters,
    etaMinutes: etaMinutes(route.durationSeconds, rules),
    deliverable: isDeliverable(route.distanceMeters, rules),
    feeCents: deliveryFeeCents(route.distanceMeters, rules),
    freeShippingFromCents: rules.freeShippingFromCents,
    maxDistanceMeters: rules.maxDistanceMeters,
    source: route.source,
  };
}
