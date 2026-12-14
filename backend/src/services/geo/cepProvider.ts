import { AppError, notFound } from '../../errors/AppError';
import type { CepAddress } from './types';

const ATTEMPTS = 2;
const TIMEOUT_MS = 6000;

async function fetchViaCep(cep: string): Promise<Record<string, string> & { erro?: unknown }> {
  const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`ViaCEP respondeu ${response.status}`);
  return response.json();
}

/**
 * Busca o endereço de um CEP no ViaCEP (serviço gratuito, sem chave).
 * Tenta duas vezes: a primeira conexão depois que o container sobe às vezes demora
 * (DNS/TLS a frio), e uma nova tentativa resolve sem a pessoa ver erro.
 */
export async function lookupCep(cep: string): Promise<CepAddress> {
  let data: (Record<string, string> & { erro?: unknown }) | null = null;
  for (let attempt = 1; attempt <= ATTEMPTS && !data; attempt++) {
    try {
      data = await fetchViaCep(cep);
    } catch {
      if (attempt === ATTEMPTS) {
        throw new AppError(502, 'Não foi possível consultar o CEP agora. Tente de novo em instantes.', 'CEP_SERVICE_UNAVAILABLE');
      }
    }
  }

  if (!data || data.erro) throw notFound('CEP não encontrado', { cep });

  return {
    cep,
    street: data.logradouro ?? '',
    neighborhood: data.bairro ?? '',
    city: data.localidade ?? '',
    state: data.uf ?? '',
  };
}
