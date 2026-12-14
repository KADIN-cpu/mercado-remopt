function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Variável de ambiente ${name} não definida`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 3001),
  databaseUrl: required('DATABASE_URL'),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
  /** Client ID do Google (Google Cloud Console). Sem ele, o login com Google fica desativado. */
  get googleClientId(): string | null {
    return process.env.GOOGLE_CLIENT_ID || null;
  },
  /** Só true em HTTPS; em localhost (HTTP) o cookie não pode ser "Secure". */
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  /**
   * Chave da Google Maps Platform (Geocoding + Routes). Opcional: sem ela, o endereço é localizado
   * pelo OpenStreetMap e a distância é estimada em linha reta.
   */
  get googleMapsApiKey(): string | null {
    return process.env.GOOGLE_MAPS_API_KEY || null;
  },
  /** De onde saem as entregas. Padrão: Praça da Sé, centro de São Paulo. */
  store: {
    name: process.env.STORE_NAME ?? 'Mercadinho',
    address: process.env.STORE_ADDRESS ?? 'Praça da Sé, Sé - São Paulo/SP',
    lat: Number(process.env.STORE_LAT ?? -23.5503),
    lng: Number(process.env.STORE_LNG ?? -46.634),
  },
};
