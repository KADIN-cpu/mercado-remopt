'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ApiError, api, type Order } from '@/lib/api';
import { formatCents, formatDateTime, formatOrderNumber } from '@/lib/format';
import { fonts, tokens } from '@/lib/theme';

const cellSx = { borderColor: tokens.line, px: 0, py: 1.25 };
const headSx = { ...cellSx, fontFamily: fonts.mono, fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'text.secondary' };
const numberSx = { ...cellSx, fontFamily: fonts.mono, textAlign: 'right' as const, whiteSpace: 'nowrap' as const };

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
    <Box sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 2, md: 4 }, pt: { xs: 5, md: 9 }, pb: 10 }}>
      <Box sx={{ mb: { xs: 5, md: 8 } }}>
        <Typography variant="overline" color="text.secondary" component="p">
          Registro · {orders ? `${orders.length} ${orders.length === 1 ? 'compra' : 'compras'}` : 'carregando'}
        </Typography>
        <Typography variant="h1" sx={{ mt: 1 }}>
          Histórico
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      {!orders && !error && (
        <Box aria-busy="true">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} variant="rectangular" height={120} sx={{ mb: 3 }} />
          ))}
        </Box>
      )}

      {orders?.length === 0 && (
        <Box sx={{ borderTop: `1px solid ${tokens.line}`, pt: 4 }}>
          <Typography color="text.secondary">
            Nenhuma compra ainda. <Link href="/" style={{ color: tokens.accent }}>Ver produtos</Link>
          </Typography>
        </Box>
      )}

      <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0, maxWidth: 860 }}>
        {orders?.map((order) => (
          <Box
            component="li"
            key={order.id}
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '220px 1fr' },
              gap: { xs: 1.5, md: 4 },
              borderTop: `1px solid ${tokens.ink}`,
              pt: 2.5,
              pb: 5,
            }}
          >
            <Box>
              <Typography variant="overline" component="p">
                Compra {formatOrderNumber(order.id)}
              </Typography>
              <Typography sx={{ fontFamily: fonts.mono, fontSize: '0.8rem', color: 'text.secondary' }}>
                {formatDateTime(order.createdAt)}
              </Typography>
              <Typography sx={{ fontFamily: fonts.display, fontSize: '1.9rem', lineHeight: 1.1, mt: 1 }}>
                {formatCents(order.totalCents)}
              </Typography>
            </Box>

            <Table size="small" aria-label={`Itens da compra ${formatOrderNumber(order.id)}`}>
              <TableHead>
                <TableRow>
                  <TableCell sx={headSx}>Produto</TableCell>
                  <TableCell sx={{ ...headSx, textAlign: 'right' }}>Qtd.</TableCell>
                  <TableCell sx={{ ...headSx, textAlign: 'right', display: { xs: 'none', sm: 'table-cell' } }}>
                    Preço unit.
                  </TableCell>
                  <TableCell sx={{ ...headSx, textAlign: 'right' }}>Subtotal</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {order.items.map((item) => (
                  <TableRow key={item.productId}>
                    <TableCell sx={{ ...cellSx, pr: 2 }}>{item.productName}</TableCell>
                    <TableCell sx={numberSx}>{item.quantity}</TableCell>
                    <TableCell sx={{ ...numberSx, display: { xs: 'none', sm: 'table-cell' } }}>
                      {formatCents(item.unitPriceCents)}
                    </TableCell>
                    <TableCell sx={numberSx}>{formatCents(item.subtotalCents)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
