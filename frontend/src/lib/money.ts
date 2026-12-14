/**
 * Converte texto digitado em número inteiro na escala pedida, sem usar ponto flutuante.
 * parseFixed("27,90", 2) → 2790 (centavos); parseFixed("7,5", 3) → 7500 (metros a partir de km).
 * Aceita vírgula ou ponto como separador decimal e "R$" na frente. Devolve null se for inválido.
 */
export function parseFixed(text: string, decimals: number): number | null {
  const clean = text.replace(/R\$|\s/g, '');
  // "1.234,56" → separador de milhar é ponto quando também há vírgula.
  const normalized = clean.includes(',') ? clean.replace(/\./g, '').replace(',', '.') : clean;
  const match = new RegExp(`^(\\d+)(?:\\.(\\d{1,${decimals}}))?$`).exec(normalized);
  if (!match) return null;
  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? '').padEnd(decimals, '0') || '0');
  const value = whole * 10 ** decimals + fraction;
  return Number.isSafeInteger(value) ? value : null;
}

/** 2790 → "27,90" (para preencher campos de edição). */
export const centsToInput = (cents: number) => (cents / 100).toFixed(2).replace('.', ',');
