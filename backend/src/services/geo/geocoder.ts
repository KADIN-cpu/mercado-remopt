import { env } from '../../config/env';
import { AppError } from '../../errors/AppError';
import type { LatLng } from './types';

export interface GeocodeQuery {
  street: string;
  number: string;
  city: string;
  state: string;
  cep: string;
}

const unavailable = () =>
  new AppError(502, 'Não foi possível localizar o endereço agora. Tente de novo em instantes.', 'GEOCODER_UNAVAILABLE');

/**
 * Converte um endereço em coordenadas (latitude/longitude).
 * Com GOOGLE_MAPS_API_KEY usa a Geocoding API do Google; sem ela, usa o Nominatim
 * (OpenStreetMap), gratuito e suficiente para desenvolvimento.
 */
export async function geocode(query: GeocodeQuery): Promise<LatLng | null> {
  return env.googleMapsApiKey ? geocodeWithGoogle(query, env.googleMapsApiKey) : geocodeWithNominatim(query);
}

async function geocodeWithGoogle(q: GeocodeQuery, key: string): Promise<LatLng | null> {
  const address = `${q.street}, ${q.number} - ${q.city} - ${q.state}, ${q.cep}, Brasil`;
  const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
  url.searchParams.set('address', address);
  url.searchParams.set('region', 'br');
  url.searchParams.set('key', key);

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
    const data = await response.json();
    if (data.status === 'ZERO_RESULTS') return null;
    if (data.status !== 'OK') throw new Error(data.status);
    const { lat, lng } = data.results[0].geometry.location;
    return { lat, lng };
  } catch {
    throw unavailable();
  }
}

async function geocodeWithNominatim(q: GeocodeQuery): Promise<LatLng | null> {
  // Tenta o endereço completo; se não achar, cai para o CEP + cidade (menos preciso, mas serve).
  const attempts: Array<Record<string, string>> = [
    { street: `${q.number} ${q.street}`, city: q.city, state: q.state, postalcode: q.cep },
    { postalcode: q.cep, city: q.city, state: q.state },
  ];

  for (const params of attempts) {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('limit', '1');
    url.searchParams.set('countrycodes', 'br');
    for (const [key, value] of Object.entries(params)) if (value) url.searchParams.set(key, value);

    let results: Array<{ lat: string; lon: string }>;
    try {
      // A política de uso do Nominatim pede um User-Agent que identifique a aplicação.
      const response = await fetch(url, {
        headers: { 'User-Agent': 'Mercadinho-dev/1.0 (projeto de estudo)' },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error(`Nominatim respondeu ${response.status}`);
      results = await response.json();
    } catch {
      throw unavailable();
    }
    if (results.length > 0) return { lat: Number(results[0].lat), lng: Number(results[0].lon) };
  }
  return null;
}
