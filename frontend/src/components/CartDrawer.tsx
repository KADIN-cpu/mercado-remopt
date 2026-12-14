'use client';

import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useState } from 'react';
import { ApiError, api, type Order } from '@/lib/api';
import { formatCents, formatOrderNumber } from '@/lib/format';
import { tokens } from '@/lib/theme';
import { clearCart, removeItem, selectCartCount, selectCartItems, selectCartTotalCents, setQuantity } from '@/store/cartSlice';
import { fetchProducts } from '@/store/productsSlice';
import { useAppDispatch, useAppSelector } from '@/store/store';
import { closeCart } from '@/store/uiSlice';
import { DeliverySection } from './delivery/DeliverySection';
import { Price } from './Price';
import { ProductArt } from './ProductArt';

type Feedback = { kind: 'success'; order: Order } | { kind: 'error'; message: string } | null;

/** Carrinho lateral: itens, quantidades, subtotal e finalizar compra. */
export function CartDrawer() {
  const dispatch = useAppDispatch();
  const open = useAppSelector((state) => state.ui.cartOpen);
  const items = useAppSelector(selectCartItems);
  const count = useAppSelector(selectCartCount);
  const totalCents = useAppSelector(selectCartTotalCents);
  const user = useAppSelector((state) => state.auth.user);
  const delivery = useAppSelector((state) => state.delivery);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  // Frete exibido (o valor cobrado é recalculado pelo backend na compra).
  const isDelivery = delivery.mode === 'entrega';
  const quote = isDelivery ? delivery.quote : null;
  const shippingCents = quote && totalCents < quote.freeShippingFromCents ? quote.feeCents : 0;
  const canCheckout = !isDelivery || Boolean(quote?.deliverable);

  const close = () => {
    dispatch(closeCart());
    if (feedback?.kind === 'success') setFeedback(null);
  };

  const checkout = async () => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const order = await api.createOrder(
        items.map(({ productId, quantity }) => ({ productId, quantity })),
        isDelivery ? delivery.form : undefined,
      );
      dispatch(clearCart());
      setFeedback({ kind: 'success', order });
    } catch (err) {
      setFeedback({ kind: 'error', message: err instanceof ApiError ? err.message : 'Não foi possível finalizar a compra.' });
    } finally {
      setSubmitting(false);
      // Atualiza o estoque exibido (e ajusta o carrinho, se algo esgotou).
      dispatch(fetchProducts());
    }
  };

  return (
    <Drawer anchor="right" open={open} onClose={close} slotProps={{ paper: { sx: { width: { xs: '100%', sm: 420 } } } }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2.5, py: 2, borderBottom: `1px solid ${tokens.line}` }}>
          <Typography variant="h2" component="h2">
            Carrinho {count > 0 && <Box component="span" sx={{ color: 'text.secondary', fontWeight: 400 }}>({count})</Box>}
          </Typography>
          <IconButton onClick={close} aria-label="Fechar carrinho">
            <CloseIcon />
          </IconButton>
        </Box>

        <Box sx={{ flex: 1, overflowY: 'auto', px: 2.5, py: 2 }}>
          {feedback?.kind === 'success' && (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <CheckCircleIcon sx={{ fontSize: 56, color: tokens.accent }} />
              <Typography variant="h2" sx={{ mt: 1 }}>
                Compra confirmada!
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                Pedido {formatOrderNumber(feedback.order.id)} · total de {formatCents(feedback.order.totalCents)}
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5, fontSize: '0.85rem' }}>
                {feedback.order.delivery.type === 'entrega'
                  ? `Entrega em ${feedback.order.delivery.address}`
                  : 'Retirada na loja (Praça da Sé, São Paulo)'}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', mt: 3, flexWrap: 'wrap' }}>
                <Button variant="outlined" component={Link} href="/historico" onClick={close}>
                  Ver histórico
                </Button>
                <Button variant="contained" onClick={close}>
                  Continuar comprando
                </Button>
              </Box>
            </Box>
          )}

          {feedback?.kind === 'error' && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setFeedback(null)}>
              {feedback.message}
            </Alert>
          )}

          {items.length === 0 && feedback?.kind !== 'success' && (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <Typography variant="h3">Seu carrinho está vazio</Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                Escolha produtos na loja e clique em “Adicionar ao carrinho”.
              </Typography>
              <Button variant="contained" onClick={close} sx={{ mt: 3 }}>
                Ver produtos
              </Button>
            </Box>
          )}

          {items.map((item) => (
            <Box key={item.productId} sx={{ display: 'grid', gridTemplateColumns: '72px 1fr', gap: 1.5, py: 2, borderBottom: `1px solid ${tokens.line}` }}>
              <Box sx={{ bgcolor: tokens.imageBg, borderRadius: 1.5, display: 'grid', placeItems: 'center', height: 72 }}>
                <ProductArt name={item.name} size={64} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                  <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>{item.name}</Typography>
                  <Typography sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{formatCents(item.priceCents * item.quantity)}</Typography>
                </Box>
                <Typography sx={{ fontSize: '0.8rem', color: 'text.secondary', mt: 0.25 }}>
                  {formatCents(item.priceCents)} cada{item.quantity >= item.stock && ' · máximo do estoque'}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                  <Box sx={{ display: 'inline-flex', alignItems: 'center', border: `1px solid ${tokens.line}`, borderRadius: 999 }}>
                    <IconButton
                      size="small"
                      aria-label={`Diminuir quantidade de ${item.name}`}
                      disabled={item.quantity <= 1}
                      onClick={() => dispatch(setQuantity({ productId: item.productId, quantity: item.quantity - 1 }))}
                    >
                      <Box component="span" sx={{ width: 18, lineHeight: 1 }}>−</Box>
                    </IconButton>
                    <Box component="output" aria-live="polite" sx={{ minWidth: 28, textAlign: 'center', fontWeight: 600 }}>
                      {item.quantity}
                    </Box>
                    <IconButton
                      size="small"
                      aria-label={`Aumentar quantidade de ${item.name}`}
                      disabled={item.quantity >= item.stock}
                      onClick={() => dispatch(setQuantity({ productId: item.productId, quantity: item.quantity + 1 }))}
                    >
                      <Box component="span" sx={{ width: 18, lineHeight: 1 }}>+</Box>
                    </IconButton>
                  </Box>
                  <IconButton size="small" aria-label={`Remover ${item.name}`} onClick={() => dispatch(removeItem(item.productId))} sx={{ ml: 'auto' }}>
                    <DeleteOutlinedIcon fontSize="small" />
                  </IconButton>
                </Box>
              </Box>
            </Box>
          ))}

          {items.length > 0 && <DeliverySection itemsSubtotalCents={totalCents} />}
        </Box>

        {items.length > 0 && (
          <Box sx={{ borderTop: `1px solid ${tokens.line}`, px: 2.5, py: 2, bgcolor: tokens.imageBg }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
              <Typography sx={{ fontSize: 'inherit' }}>
                Itens ({count}):
              </Typography>
              <Typography sx={{ fontSize: 'inherit' }}>{formatCents(totalCents)}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', mt: 0.5 }}>
              <Typography sx={{ fontSize: 'inherit' }}>Frete:</Typography>
              <Typography sx={{ fontSize: 'inherit', color: isDelivery && !quote ? 'text.secondary' : 'text.primary' }}>
                {!isDelivery ? 'Grátis (retirada)' : !quote ? 'calcule acima' : shippingCents === 0 ? 'Grátis' : formatCents(shippingCents)}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1, pt: 1, borderTop: `1px solid ${tokens.line}` }}>
              <Typography sx={{ fontWeight: 700 }}>Total:</Typography>
              <Price cents={totalCents + shippingCents} size="small" />
            </Box>
            <Button variant="contained" size="large" fullWidth onClick={checkout} disabled={submitting || !canCheckout} sx={{ mt: 1.5, py: 1.2 }}
              startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
            >
              {submitting ? 'Finalizando…' : !canCheckout ? (quote ? 'Endereço fora da área de entrega' : 'Calcule o frete para continuar') : 'Finalizar compra'}
            </Button>
            <Typography sx={{ mt: 1, fontSize: '0.75rem', color: 'text.secondary', textAlign: 'center' }}>
              {user ? `Comprando como ${user.firstName}. ` : ''}Preço e estoque são conferidos de novo na hora da compra.
            </Typography>
          </Box>
        )}
      </Box>
    </Drawer>
  );
}
