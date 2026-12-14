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
};
