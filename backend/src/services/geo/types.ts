export interface CepAddress {
  cep: string; // só dígitos
  street: string;
  neighborhood: string;
  city: string;
  state: string;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Route {
  distanceMeters: number;
  durationSeconds: number;
  /** De onde veio a distância: rota real do Google ou estimativa em linha reta. */
  source: 'google' | 'estimate';
}
