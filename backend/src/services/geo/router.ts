import { env } from '../../config/env';
import type { LatLng, Route } from './types';

/** Fator para estimar a distância de rua a partir da linha reta (ruas não são retas). */
const ROAD_FACTOR = 1.35;
/** Velocidade média estimada de um entregador na cidade. */
const AVERAGE_SPEED_KMH = 25;

/**
 * Distância e tempo de carro entre a loja e o cliente.
 * Com GOOGLE_MAPS_API_KEY usa a Routes API (rota real pelas ruas); sem ela, ou se o Google falhar,
 * estima pela linha reta × 1,35.
 */
export async function routeBetween(origin: LatLng, destination: LatLng): Promise<Route> {
  if (env.googleMapsApiKey) {
    const route = await routeWithGoogle(origin, destination, env.googleMapsApiKey).catch(() => null);
    if (route) return route;
  }
  return estimateRoute(origin, destination);
}

export function estimateRoute(origin: LatLng, destination: LatLng): Route {
  const distanceMeters = Math.round(haversineMeters(origin, destination) * ROAD_FACTOR);
  const durationSeconds = Math.round((distanceMeters / 1000 / AVERAGE_SPEED_KMH) * 3600);
  return { distanceMeters, durationSeconds, source: 'estimate' };
}

/** Distância em linha reta sobre a superfície da Terra (fórmula de haversine). */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

async function routeWithGoogle(origin: LatLng, destination: LatLng, key: string): Promise<Route | null> {
  const point = ({ lat, lng }: LatLng) => ({ location: { latLng: { latitude: lat, longitude: lng } } });
  const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key,
      // Pede só os campos usados: o Google cobra por campo e responde mais rápido.
      'X-Goog-FieldMask': 'routes.distanceMeters,routes.duration',
    },
    body: JSON.stringify({ origin: point(origin), destination: point(destination), travelMode: 'DRIVE' }),
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) return null;

  const data = await response.json();
  const route = data.routes?.[0];
  if (!route?.distanceMeters) return null;
  return {
    distanceMeters: route.distanceMeters,
    durationSeconds: Number.parseInt(String(route.duration ?? '0'), 10) || 0,
    source: 'google',
  };
}
