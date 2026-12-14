import { AppError, notFound } from '../../errors/AppError';
import type { CepAddress } from './types';

/** Busca o endereço de um CEP no ViaCEP (serviço gratuito, sem chave). */
export async function lookupCep(cep: string): Promise<CepAddress> {
  let data: Record<string, string> & { erro?: unknown };
  try {
    const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw new Error(`ViaCEP respondeu ${response.status}`);
    data = await response.json();
  } catch {
    throw new AppError(502, 'Não foi possível consultar o CEP agora. Tente de novo em instantes.', 'CEP_SERVICE_UNAVAILABLE');
  }

  if (data.erro) throw notFound('CEP não encontrado', { cep });

  return {
    cep,
    street: data.logradouro ?? '',
    neighborhood: data.bairro ?? '',
    city: data.localidade ?? '',
    state: data.uf ?? '',
  };
}
