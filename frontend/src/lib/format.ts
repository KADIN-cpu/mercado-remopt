const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' });

/**
 * Formata centavos como reais (2790 → "R$ 27,90").
 * Os cálculos são todos em centavos inteiros; a divisão por 100 acontece só aqui, para exibir.
 */
export const formatCents = (cents: number) => brl.format(cents / 100);

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

export const formatOrderNumber = (id: number) => `Nº ${String(id).padStart(4, '0')}`;
