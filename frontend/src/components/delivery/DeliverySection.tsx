'use client';

import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import { ApiError, api } from '@/lib/api';
import { formatCents } from '@/lib/format';
import { tokens } from '@/lib/theme';
import { loggedIn } from '@/store/authSlice';
import { setCepAddress, setMode, setQuote, updateForm } from '@/store/deliverySlice';
import { useAppDispatch, useAppSelector } from '@/store/store';
import { DeliveryMap } from './DeliveryMap';

const formatCep = (digits: string) => (digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5, 8)}` : digits);
const formatKm = (meters: number) => `${(meters / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;

/** Entrega ou retirada; para entrega: CEP → endereço → frete, prazo e mapa. */
export function DeliverySection({ itemsSubtotalCents }: { itemsSubtotalCents: number }) {
  const dispatch = useAppDispatch();
  const { mode, form, cepAddress, quote } = useAppSelector((state) => state.delivery);
  const user = useAppSelector((state) => state.auth.user);
  const [lookingUp, setLookingUp] = useState(false);
  const [quoting, setQuoting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveToAccount, setSaveToAccount] = useState(true);

  // Quem está logado e já salvou um endereço começa com ele preenchido.
  useEffect(() => {
    if (user?.address && !form.cep) {
      const { cep, number, complement, ...rest } = user.address;
      dispatch(updateForm({ cep, number, complement }));
      dispatch(setCepAddress({ cep, ...rest }));
    }
  }, [user, form.cep, dispatch]);

  // Com os 8 dígitos do CEP, busca rua, bairro e cidade.
  useEffect(() => {
    if (form.cep.length !== 8 || cepAddress?.cep === form.cep) return;
    let cancelled = false;
    api
      .lookupCep(form.cep)
      .then((address) => {
        if (cancelled) return;
        dispatch(setCepAddress(address));
        setError(null);
      })
      .catch((err) => !cancelled && setError(err instanceof ApiError ? err.message : 'Não foi possível buscar o CEP.'))
      .finally(() => !cancelled && setLookingUp(false));
    return () => {
      cancelled = true;
    };
  }, [form.cep, cepAddress, dispatch]);

  const calculate = async () => {
    setQuoting(true);
    setError(null);
    try {
      const result = await api.quoteShipping(form);
      dispatch(setQuote(result));
      if (user && saveToAccount) dispatch(loggedIn(await api.saveAddress(form)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível calcular o frete.');
    } finally {
      setQuoting(false);
    }
  };

  const free = quote ? itemsSubtotalCents >= quote.freeShippingFromCents : false;

  return (
    <Box component="section" aria-label="Entrega" sx={{ pt: 2 }}>
      <Typography variant="h3" sx={{ mb: 1 }}>
        Como você quer receber?
      </Typography>
      <ToggleButtonGroup
        exclusive
        fullWidth
        size="small"
        value={mode}
        onChange={(_e, value) => value && dispatch(setMode(value))}
        sx={{ mb: 1.5, '& .MuiToggleButton-root': { textTransform: 'none', gap: 0.75, fontWeight: 600 } }}
      >
        <ToggleButton value="entrega">
          <LocalShippingOutlinedIcon fontSize="small" /> Entregar
        </ToggleButton>
        <ToggleButton value="retirada">
          <StorefrontOutlinedIcon fontSize="small" /> Retirar na loja
        </ToggleButton>
      </ToggleButtonGroup>

      {mode === 'retirada' ? (
        <Typography sx={{ fontSize: '0.9rem', color: 'text.secondary' }}>
          Retire grátis na loja: <strong>Praça da Sé, São Paulo</strong>. O pedido fica pronto em cerca de 20 minutos.
        </Typography>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 1 }}>
            <TextField
              label="CEP"
              value={formatCep(form.cep)}
              onChange={(e) => {
                const cep = e.target.value.replace(/\D/g, '').slice(0, 8);
                if (cep.length === 8 && cep !== form.cep) setLookingUp(true);
                dispatch(updateForm({ cep }));
              }}
              slotProps={{
                htmlInput: { inputMode: 'numeric', autoComplete: 'postal-code' },
                input: { endAdornment: lookingUp ? <CircularProgress size={16} /> : undefined },
              }}
              placeholder="00000-000"
            />
            <TextField label="Número" value={form.number} onChange={(e) => dispatch(updateForm({ number: e.target.value }))} slotProps={{ htmlInput: { maxLength: 10 } }} />
          </Box>

          {cepAddress && (
            <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary' }}>
              {cepAddress.street || 'CEP geral'} – {cepAddress.neighborhood && `${cepAddress.neighborhood}, `}
              {cepAddress.city}/{cepAddress.state}
            </Typography>
          )}

          <TextField
            label="Complemento (opcional)"
            value={form.complement}
            onChange={(e) => dispatch(updateForm({ complement: e.target.value }))}
            slotProps={{ htmlInput: { maxLength: 60 } }}
          />

          {user && (
            <FormControlLabel
              control={<Checkbox size="small" checked={saveToAccount} onChange={(e) => setSaveToAccount(e.target.checked)} />}
              label={<Typography sx={{ fontSize: '0.85rem' }}>Salvar como meu endereço</Typography>}
            />
          )}

          <Button
            variant="outlined"
            onClick={calculate}
            disabled={quoting || form.cep.length !== 8 || !form.number.trim()}
            startIcon={quoting ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            {quoting ? 'Calculando…' : quote ? 'Calcular de novo' : 'Calcular frete'}
          </Button>

          {error && <Alert severity="error">{error}</Alert>}

          {quote && (
            <Box sx={{ border: `1px solid ${tokens.line}`, borderRadius: 2, p: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Typography sx={{ fontSize: '0.85rem' }}>{quote.formattedAddress}</Typography>
              <DeliveryMap customer={quote.location} store={quote.store.location} />
              {quote.deliverable ? (
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1 }}>
                  <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary' }}>
                    {formatKm(quote.distanceMeters)} da loja · chega em ~{quote.etaMinutes} min
                  </Typography>
                  <Typography sx={{ fontWeight: 700, color: free ? tokens.accent : 'text.primary', whiteSpace: 'nowrap' }}>
                    {free ? 'Frete grátis' : formatCents(quote.feeCents)}
                  </Typography>
                </Box>
              ) : (
                <Alert severity="warning">
                  Ainda não entregamos aqui: fica a {formatKm(quote.distanceMeters)} da loja (limite de{' '}
                  {formatKm(quote.maxDistanceMeters)}). Você pode retirar na loja.
                </Alert>
              )}
              {!free && quote.deliverable && (
                <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                  Frete grátis em compras a partir de {formatCents(quote.freeShippingFromCents)}.
                  {quote.source === 'estimate' && ' Distância estimada.'}
                </Typography>
              )}
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}
