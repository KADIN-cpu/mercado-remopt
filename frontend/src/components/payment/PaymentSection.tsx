'use client';

import CreditCardIcon from '@mui/icons-material/CreditCard';
import LocalAtmIcon from '@mui/icons-material/LocalAtm';
import PixIcon from '@mui/icons-material/Pix';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import type { PaymentInput, PaymentMethod } from '@/lib/api';
import { formatCents } from '@/lib/format';
import { parseFixed } from '@/lib/money';
import { formatCardNumber, formatExpiry } from '@/lib/payment';
import { tokens } from '@/lib/theme';

export interface PaymentFormState {
  method: PaymentMethod;
  card: { number: string; holder: string; expiry: string; cvv: string };
  needsChange: boolean;
  /** "Troco para quanto?" em reais, como a pessoa digitou. */
  cashGiven: string;
}

export const initialPaymentState: PaymentFormState = {
  method: 'pix',
  card: { number: '', holder: '', expiry: '', cvv: '' },
  needsChange: false,
  cashGiven: '',
};

/**
 * Converte o formulário no que vai para a API, ou explica o que falta.
 * A validação de verdade (cartão, troco) é do backend; aqui é só para avisar antes.
 */
export function readPayment(state: PaymentFormState, totalCents: number): { input: PaymentInput } | { error: string } {
  const { method, card } = state;
  if (method === 'credito' || method === 'debito') {
    if (card.number.replace(/\D/g, '').length < 13) return { error: 'Preencha o número do cartão.' };
    if (!card.holder.trim()) return { error: 'Preencha o nome impresso no cartão.' };
    if (!/^\d{2}\/\d{2}$/.test(card.expiry)) return { error: 'Preencha a validade no formato MM/AA.' };
    if (!/^\d{3,4}$/.test(card.cvv)) return { error: 'Preencha o CVV (3 ou 4 números).' };
    return { input: { method, card } };
  }
  if (method === 'entrega_dinheiro' && state.needsChange) {
    const given = parseFixed(state.cashGiven, 2);
    if (!given) return { error: 'Informe para quanto precisa de troco (ex.: 100,00).' };
    if (given < totalCents) return { error: `O valor para troco precisa ser pelo menos ${formatCents(totalCents)}.` };
    return { input: { method, cashGivenCents: given } };
  }
  return { input: { method } };
}

function Option({ selected, onClick, icon, title, hint }: { selected: boolean; onClick: () => void; icon: ReactNode; title: string; hint: string }) {
  return (
    <ButtonBase
      onClick={onClick}
      role="radio"
      aria-checked={selected}
      sx={{
        justifyContent: 'flex-start',
        textAlign: 'left',
        gap: 1.25,
        p: 1.25,
        borderRadius: 1.5,
        border: `${selected ? 2 : 1}px solid ${selected ? tokens.accent : tokens.line}`,
        bgcolor: selected ? '#EAF5EE' : 'background.paper',
        '&.Mui-focusVisible': { outline: `3px solid ${tokens.accent}`, outlineOffset: 2 },
      }}
    >
      <Box sx={{ color: selected ? tokens.accent : 'text.secondary', display: 'flex' }}>{icon}</Box>
      <Box>
        <Typography sx={{ fontWeight: 600, fontSize: '0.9rem', lineHeight: 1.2 }}>{title}</Typography>
        <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>{hint}</Typography>
      </Box>
    </ButtonBase>
  );
}

/** Escolha da forma de pagamento (SIMULAÇÃO: nada é cobrado de verdade). */
export function PaymentSection({
  value,
  onChange,
  totalCents,
  deliveryMode,
}: {
  value: PaymentFormState;
  onChange: (next: PaymentFormState) => void;
  totalCents: number;
  deliveryMode: 'entrega' | 'retirada';
}) {
  const set = (patch: Partial<PaymentFormState>) => onChange({ ...value, ...patch });
  const setCard = (patch: Partial<PaymentFormState['card']>) => set({ card: { ...value.card, ...patch } });
  const onArrival = deliveryMode === 'entrega' ? 'na entrega' : 'na retirada';

  const given = parseFixed(value.cashGiven, 2);
  const change = given !== null ? given - totalCents : null;

  const opt = (method: PaymentMethod, icon: ReactNode, title: string, hint: string) => (
    <Option selected={value.method === method} onClick={() => set({ method })} icon={icon} title={title} hint={hint} />
  );

  return (
    <Box component="section" aria-label="Pagamento" sx={{ pt: 2.5 }}>
      <Typography variant="h3" sx={{ mb: 0.5 }}>
        Pagamento
      </Typography>
      <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', mb: 1.25 }}>
        Simulação para testes: nenhum valor é cobrado.
      </Typography>

      <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, mb: 0.75 }}>Pagar agora</Typography>
      <Box role="radiogroup" aria-label="Pagar agora" sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 0.75, mb: 1.5 }}>
        {opt('pix', <PixIcon fontSize="small" />, 'Pix', 'QR Code')}
        {opt('credito', <CreditCardIcon fontSize="small" />, 'Crédito', 'no site')}
        {opt('debito', <CreditCardIcon fontSize="small" />, 'Débito', 'no site')}
      </Box>

      <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, mb: 0.75 }}>Pagar {onArrival}</Typography>
      <Box role="radiogroup" aria-label={`Pagar ${onArrival}`} sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 0.75 }}>
        {opt('entrega_credito', <CreditCardIcon fontSize="small" />, 'Crédito', 'na maquininha')}
        {opt('entrega_debito', <CreditCardIcon fontSize="small" />, 'Débito', 'na maquininha')}
        {opt('entrega_dinheiro', <LocalAtmIcon fontSize="small" />, 'Dinheiro', 'com troco')}
      </Box>

      {(value.method === 'credito' || value.method === 'debito') && (
        <Box sx={{ mt: 1.5, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          <TextField
            label="Número do cartão"
            value={value.card.number}
            onChange={(e) => setCard({ number: formatCardNumber(e.target.value) })}
            slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'cc-number' } }}
          />
          <TextField
            label="Nome impresso no cartão"
            value={value.card.holder}
            onChange={(e) => setCard({ holder: e.target.value.toUpperCase() })}
            slotProps={{ htmlInput: { autoComplete: 'cc-name', maxLength: 60 } }}
          />
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
            <TextField
              label="Validade (MM/AA)"
              value={value.card.expiry}
              onChange={(e) => setCard({ expiry: formatExpiry(e.target.value) })}
              slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'cc-exp' } }}
            />
            <TextField
              label="CVV"
              value={value.card.cvv}
              onChange={(e) => setCard({ cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })}
              slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'cc-csc' } }}
            />
          </Box>
          <Alert severity="info" sx={{ fontSize: '0.78rem', py: 0 }}>
            Cartões de teste: <strong>4111 1111 1111 1111</strong> (aprovado) ou <strong>4000 0000 0000 0002</strong> (recusado),
            com qualquer validade futura e CVV. Não use um cartão de verdade.
          </Alert>
        </Box>
      )}

      {value.method === 'entrega_dinheiro' && (
        <Box sx={{ mt: 1.5 }}>
          <FormControlLabel
            control={<Checkbox size="small" checked={value.needsChange} onChange={(e) => set({ needsChange: e.target.checked })} />}
            label={<Typography sx={{ fontSize: '0.9rem' }}>Preciso de troco</Typography>}
          />
          {value.needsChange && (
            <>
              <TextField
                label="Troco para quanto?"
                value={value.cashGiven}
                onChange={(e) => set({ cashGiven: e.target.value })}
                placeholder="100,00"
                fullWidth
                sx={{ mt: 0.5 }}
                slotProps={{ input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> }, htmlInput: { inputMode: 'decimal' } }}
              />
              <Typography role="status" sx={{ mt: 1, fontSize: '0.9rem', color: change !== null && change < 0 ? tokens.danger : 'text.primary' }}>
                {change === null
                  ? `Total a pagar: ${formatCents(totalCents)} (itens + frete).`
                  : change < 0
                    ? `Faltam ${formatCents(-change)} para cobrir o total de ${formatCents(totalCents)}.`
                    : <>Troco: <strong>{formatCents(change)}</strong> (total de {formatCents(totalCents)}, já com o frete).</>}
              </Typography>
            </>
          )}
        </Box>
      )}
    </Box>
  );
}
