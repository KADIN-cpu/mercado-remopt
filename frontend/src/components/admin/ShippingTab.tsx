'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, api, type ShippingRules } from '@/lib/api';
import { formatCents } from '@/lib/format';
import { centsToInput, parseFixed } from '@/lib/money';
import { tokens } from '@/lib/theme';

interface Form {
  baseFee: string;
  perKm: string;
  freeFrom: string;
  maxKm: string;
  prepMinutes: string;
}

const toForm = (r: ShippingRules): Form => ({
  baseFee: centsToInput(r.baseFeeCents),
  perKm: centsToInput(r.perKmCents),
  freeFrom: centsToInput(r.freeShippingFromCents),
  maxKm: (r.maxDistanceMeters / 1000).toString().replace('.', ','),
  prepMinutes: String(r.preparationMinutes),
});

/** Converte o formulário (reais, km, minutos) nas unidades da API (centavos, metros). */
function toRules(form: Form): ShippingRules | null {
  const baseFeeCents = parseFixed(form.baseFee, 2);
  const perKmCents = parseFixed(form.perKm, 2);
  const freeShippingFromCents = parseFixed(form.freeFrom, 2);
  const maxDistanceMeters = parseFixed(form.maxKm, 3);
  const preparationMinutes = /^\d+$/.test(form.prepMinutes.trim()) ? Number(form.prepMinutes) : null;
  if ([baseFeeCents, perKmCents, freeShippingFromCents, maxDistanceMeters, preparationMinutes].some((v) => v === null)) return null;
  return { baseFeeCents: baseFeeCents!, perKmCents: perKmCents!, freeShippingFromCents: freeShippingFromCents!, maxDistanceMeters: maxDistanceMeters!, preparationMinutes: preparationMinutes! };
}

const reais = { input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> }, htmlInput: { inputMode: 'decimal' as const } };

export function ShippingTab() {
  const [form, setForm] = useState<Form | null>(null);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.admin
      .shippingRules()
      .then((rules) => setForm(toForm(rules)))
      .catch(() => setMessage({ kind: 'error', text: 'Não foi possível carregar as regras.' }));
  }, []);

  if (!form) return message ? <Alert severity="error">{message.text}</Alert> : <Skeleton variant="rounded" height={320} />;

  const rules = toRules(form);
  const set = (patch: Partial<Form>) => setForm({ ...form, ...patch });

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!rules) return setMessage({ kind: 'error', text: 'Confira os campos: use números como 5,00 ou 7,5.' });
    setSaving(true);
    try {
      setForm(toForm(await api.admin.saveShippingRules(rules)));
      setMessage({ kind: 'success', text: 'Regras do frete salvas. Valem para os próximos cálculos.' });
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof ApiError ? err.message : 'Não foi possível salvar.' });
    } finally {
      setSaving(false);
    }
  };

  // Exemplo ao vivo: quanto custa uma entrega de 5 km com as regras digitadas.
  const example = rules ? rules.baseFeeCents + Math.round(rules.perKmCents * 5) : null;

  return (
    <Box component="form" onSubmit={save} sx={{ bgcolor: 'background.paper', border: `1px solid ${tokens.line}`, borderRadius: 2, p: { xs: 2, md: 3 }, maxWidth: 720 }}>
      <Typography variant="h2">Regras do frete</Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2.5 }}>
        Frete = taxa fixa + valor por km rodado. Compras acima do valor mínimo não pagam frete.
      </Typography>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
        <TextField label="Taxa fixa por entrega" value={form.baseFee} onChange={(e) => set({ baseFee: e.target.value })} slotProps={reais} />
        <TextField label="Valor por km" value={form.perKm} onChange={(e) => set({ perKm: e.target.value })} slotProps={reais} />
        <TextField label="Frete grátis a partir de" value={form.freeFrom} onChange={(e) => set({ freeFrom: e.target.value })} slotProps={reais} />
        <TextField
          label="Raio máximo de entrega"
          value={form.maxKm}
          onChange={(e) => set({ maxKm: e.target.value })}
          slotProps={{ input: { endAdornment: <InputAdornment position="end">km</InputAdornment> }, htmlInput: { inputMode: 'decimal' } }}
        />
        <TextField
          label="Tempo de separação do pedido"
          value={form.prepMinutes}
          onChange={(e) => set({ prepMinutes: e.target.value })}
          slotProps={{ input: { endAdornment: <InputAdornment position="end">min</InputAdornment> }, htmlInput: { inputMode: 'numeric' } }}
        />
      </Box>

      <Typography sx={{ mt: 2, fontSize: '0.9rem', color: 'text.secondary' }}>
        {example !== null ? (
          <>
            Exemplo: entrega a 5 km custa <strong>{formatCents(example)}</strong>
            {rules && ` (grátis em compras a partir de ${formatCents(rules.freeShippingFromCents)})`}.
          </>
        ) : (
          'Preencha os campos com números para ver um exemplo.'
        )}
      </Typography>

      {message && (
        <Alert severity={message.kind} sx={{ mt: 2 }} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}

      <Button type="submit" variant="contained" size="large" disabled={saving} sx={{ mt: 2.5 }}>
        {saving ? 'Salvando…' : 'Salvar regras'}
      </Button>
    </Box>
  );
}
