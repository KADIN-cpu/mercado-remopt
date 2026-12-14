'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ApiError, api, type Order } from '@/lib/api';
import { formatCents, formatDateTime, formatOrderNumber } from '@/lib/format';
import { paymentLine } from '@/lib/payment';
import { tokens } from '@/lib/theme';
import { ProductArt } from './ProductArt';

const label = { fontSize: '0.72rem', textTransform: 'uppercase' as const, letterSpacing: '0.04em', color: 'text.secondary' };

export function OrderHistory() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listOrders()
      .then(setOrders)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Não foi possível carregar o histórico.'));
  }, []);

  return (
    <Box sx={{ maxWidth: 960, mx: 'auto', px: { xs: 2, md: 3 }, py: { xs: 2.5, md: 4 } }}>
      <Typography variant="h1">Histórico de compras</Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>
        {orders ? `${orders.length} ${orders.length === 1 ? 'compra registrada' : 'compras registradas'}` : 'Carregando…'}
      </Typography>

      {error && <Alert severity="error">{error}</Alert>}

      {!orders && !error && Array.from({ length: 2 }, (_, i) => <Skeleton key={i} variant="rounded" height={160} sx={{ mb: 2 }} />)}

      {orders?.length === 0 && (
        <Box sx={{ bgcolor: 'background.paper', border: `1px solid ${tokens.line}`, borderRadius: 2, p: 4, textAlign: 'center' }}>
          <Typography variant="h2">Nenhuma compra ainda</Typography>
          <Button variant="contained" component={Link} href="/" sx={{ mt: 2 }}>
            Ver produtos
          </Button>
        </Box>
      )}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {orders?.map((order) => (
          <Box key={order.id} component="article" sx={{ bgcolor: 'background.paper', border: `1px solid ${tokens.line}`, borderRadius: 2, overflow: 'hidden' }}>
            <Box sx={{ bgcolor: tokens.imageBg, borderBottom: `1px solid ${tokens.line}`, px: 2.5, py: 1.5, display: 'flex', gap: { xs: 2, sm: 5 }, flexWrap: 'wrap' }}>
              <Box>
                <Typography sx={label}>Pedido realizado</Typography>
                <Typography sx={{ fontWeight: 600 }}>{formatDateTime(order.createdAt)}</Typography>
              </Box>
              <Box>
                <Typography sx={label}>Total</Typography>
                <Typography sx={{ fontWeight: 600 }}>{formatCents(order.totalCents)}</Typography>
              </Box>
              <Box sx={{ ml: { sm: 'auto' } }}>
                <Typography sx={label}>Pedido</Typography>
                <Typography sx={{ fontWeight: 600 }}>{formatOrderNumber(order.id)}</Typography>
              </Box>
            </Box>

            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {order.items.map((item) => (
                <Box
                  component="li"
                  key={item.productId}
                  sx={{ display: 'grid', gridTemplateColumns: '56px 1fr auto', gap: 2, alignItems: 'center', px: 2.5, py: 1.5, '& + &': { borderTop: `1px solid ${tokens.line}` } }}
                >
                  <Box sx={{ bgcolor: tokens.imageBg, borderRadius: 1, display: 'grid', placeItems: 'center', height: 56 }}>
                    <ProductArt name={item.productName} size={48} />
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 600 }}>{item.productName}</Typography>
                    <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary' }}>
                      {item.quantity} × {formatCents(item.unitPriceCents)}
                    </Typography>
                  </Box>
                  <Typography sx={{ fontWeight: 700 }}>{formatCents(item.subtotalCents)}</Typography>
                </Box>
              ))}
            </Box>

            <Box
              sx={{
                borderTop: `1px solid ${tokens.line}`,
                px: 2.5,
                py: 1.5,
                display: 'flex',
                justifyContent: 'space-between',
                gap: 2,
                flexWrap: 'wrap',
                fontSize: '0.85rem',
                color: 'text.secondary',
              }}
            >
              <Typography sx={{ fontSize: 'inherit' }}>
                {order.delivery.type === 'entrega' ? (
                  <>
                    <strong>Entrega:</strong> {order.delivery.address}
                    {order.delivery.distanceMeters !== null &&
                      ` · ${(order.delivery.distanceMeters / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`}
                  </>
                ) : (
                  <>
                    <strong>Retirada na loja</strong>
                  </>
                )}
              </Typography>
              <Typography sx={{ fontSize: 'inherit' }}>
                Itens {formatCents(order.itemsSubtotalCents)} + frete{' '}
                {order.shippingCents === 0 ? 'grátis' : formatCents(order.shippingCents)}
                {paymentLine(order) && ` · ${paymentLine(order)}`}
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
