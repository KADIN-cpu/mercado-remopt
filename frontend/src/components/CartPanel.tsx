'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useState } from 'react';
import { ApiError, api, type Order } from '@/lib/api';
import { formatCents, formatOrderNumber } from '@/lib/format';
import { fonts, tokens } from '@/lib/theme';
import { clearCart, removeItem, selectCartItems, selectCartTotalCents, setQuantity } from '@/store/cartSlice';
import { useAppDispatch, useAppSelector } from '@/store/store';
import { QuantityStepper } from './QuantityStepper';

type Feedback = { kind: 'success'; order: Order } | { kind: 'error'; message: string } | null;

/** Carrinho: itens, subtotais, total e o botão de finalizar a compra. */
export function CartPanel({ onPurchaseFinished }: { onPurchaseFinished: () => void }) {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectCartItems);
  const totalCents = useAppSelector(selectCartTotalCents);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const checkout = async () => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const order = await api.createOrder(items.map(({ productId, quantity }) => ({ productId, quantity })));
      dispatch(clearCart());
      setFeedback({ kind: 'success', order });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Não foi possível finalizar a compra.';
      setFeedback({ kind: 'error', message });
    } finally {
      setSubmitting(false);
      // Recarrega os produtos para mostrar o estoque atualizado (e ajustar o carrinho, se preciso).
      onPurchaseFinished();
    }
  };

  return (
    <Box
      component="aside"
      aria-labelledby="cart-title"
      sx={{
        position: { md: 'sticky' },
        top: { md: 24 },
        bgcolor: 'background.paper',
        border: `1px solid ${tokens.line}`,
        p: { xs: 2.5, md: 3 },
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Typography id="cart-title" variant="h2" component="h2">
          Carrinho
        </Typography>
        <Typography variant="overline" color="text.secondary">
          {items.length} {items.length === 1 ? 'item' : 'itens'}
        </Typography>
      </Box>

      {feedback?.kind === 'success' && (
        <Alert severity="success" sx={{ mt: 2 }} onClose={() => setFeedback(null)}>
          Compra {formatOrderNumber(feedback.order.id)} confirmada: {formatCents(feedback.order.totalCents)}.{' '}
          <Link href="/historico" style={{ color: 'inherit' }}>
            Ver no histórico
          </Link>
        </Alert>
      )}
      {feedback?.kind === 'error' && (
        <Alert severity="error" sx={{ mt: 2 }} onClose={() => setFeedback(null)}>
          {feedback.message}
        </Alert>
      )}

      {items.length === 0 ? (
        <Typography color="text.secondary" sx={{ mt: 3, mb: 1 }}>
          Seu carrinho está vazio. Escolha a quantidade de um produto e clique em Adicionar.
        </Typography>
      ) : (
        <>
          <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2 }}>
            {items.map((item) => (
              <Box component="li" key={item.productId} sx={{ py: 2, borderTop: `1px solid ${tokens.line}` }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                  <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>{item.name}</Typography>
                  <Typography sx={{ fontFamily: fonts.mono, whiteSpace: 'nowrap' }}>
                    {formatCents(item.priceCents * item.quantity)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 1, flexWrap: 'wrap' }}>
                  <QuantityStepper
                    label={`Quantidade de ${item.name} no carrinho`}
                    value={item.quantity}
                    max={item.stock}
                    onChange={(quantity) => dispatch(setQuantity({ productId: item.productId, quantity }))}
                  />
                  <Typography component="span" sx={{ fontFamily: fonts.mono, fontSize: '0.75rem', color: 'text.secondary' }}>
                    × {formatCents(item.priceCents)}
                    {item.quantity >= item.stock && ' · máx.'}
                  </Typography>
                  <Button
                    size="small"
                    color="inherit"
                    onClick={() => dispatch(removeItem(item.productId))}
                    sx={{ ml: 'auto', color: 'text.secondary', textDecoration: 'underline', textUnderlineOffset: 3 }}
                  >
                    Remover
                  </Button>
                </Box>
              </Box>
            ))}
          </Box>

          <Box
            sx={{
              borderTop: `1px solid ${tokens.ink}`,
              pt: 2,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
            }}
          >
            <Typography variant="overline">Total</Typography>
            <Typography sx={{ fontFamily: fonts.display, fontSize: '2rem', lineHeight: 1 }}>
              {formatCents(totalCents)}
            </Typography>
          </Box>

          <Button
            variant="contained"
            size="large"
            fullWidth
            onClick={checkout}
            disabled={submitting}
            sx={{ mt: 2.5, py: 1.4 }}
            startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
          >
            {submitting ? 'Finalizando…' : 'Finalizar compra'}
          </Button>
          <Typography sx={{ mt: 1.5, fontSize: '0.8rem', color: 'text.secondary' }}>
            Preços e estoque são conferidos de novo pelo servidor na hora da compra.
          </Typography>
        </>
      )}
    </Box>
  );
}
