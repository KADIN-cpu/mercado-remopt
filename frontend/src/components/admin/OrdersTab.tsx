'use client';

import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import ScheduleIcon from '@mui/icons-material/Schedule';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import type { Order } from '@/lib/api';
import { formatCents, formatDateTime, formatOrderNumber } from '@/lib/format';
import { paymentLine } from '@/lib/payment';
import { tokens } from '@/lib/theme';
import { isOverdue, msUntilDeadline } from './useOrderWatcher';

const clock = (ms: number) => {
  const total = Math.floor(Math.abs(ms) / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};
const time = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export function OrdersTab({
  orders,
  now,
  onAcknowledge,
}: {
  orders: Order[];
  now: number;
  onAcknowledge: (id: number) => Promise<void>;
}) {
  const [filter, setFilter] = useState<'pending' | 'all'>('pending');
  const [busy, setBusy] = useState<number | null>(null);
  const pending = orders.filter((o) => !o.acknowledgedAt);
  // Atrasados primeiro, depois os novos do mais antigo para o mais novo (quem espera há mais tempo).
  const visible =
    filter === 'pending'
      ? [...pending].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      : orders;

  const confirm = async (id: number) => {
    setBusy(id);
    try {
      await onAcknowledge(id);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, gap: 2, flexWrap: 'wrap' }}>
        <Typography color="text.secondary">
          Confirme cada pedido novo em até 5 minutos. Depois disso ele aparece como <strong>precisa de atenção</strong>.
        </Typography>
        <ToggleButtonGroup size="small" exclusive value={filter} onChange={(_e, v) => v && setFilter(v)}>
          <ToggleButton value="pending" sx={{ textTransform: 'none' }}>
            Aguardando ({pending.length})
          </ToggleButton>
          <ToggleButton value="all" sx={{ textTransform: 'none' }}>
            Todos ({orders.length})
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {visible.length === 0 && (
        <Box sx={{ bgcolor: 'background.paper', border: `1px solid ${tokens.line}`, borderRadius: 2, p: 4, textAlign: 'center' }}>
          <CheckCircleOutlinedIcon sx={{ fontSize: 40, color: tokens.accent }} />
          <Typography variant="h3" component="h2" sx={{ mt: 1 }}>
            {filter === 'pending' ? 'Nenhum pedido aguardando' : 'Nenhum pedido ainda'}
          </Typography>
          <Typography color="text.secondary">Quando chegar um pedido, o sino toca e ele aparece aqui.</Typography>
        </Box>
      )}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {visible.map((order) => {
          const overdue = isOverdue(order, now);
          const remaining = msUntilDeadline(order, now);
          return (
            <Box
              key={order.id}
              component="article"
              sx={{
                bgcolor: 'background.paper',
                border: `1px solid ${overdue ? tokens.danger : tokens.line}`,
                borderLeft: `6px solid ${overdue ? tokens.danger : order.acknowledgedAt ? tokens.line : tokens.warning}`,
                borderRadius: 2,
                p: 2,
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr auto' },
                gap: 2,
                alignItems: 'center',
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'baseline', flexWrap: 'wrap' }}>
                  <Typography sx={{ fontWeight: 700 }}>Pedido {formatOrderNumber(order.id)}</Typography>
                  <Typography sx={{ fontWeight: 700 }}>{formatCents(order.totalCents)}</Typography>
                  <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary' }}>{formatDateTime(order.createdAt)}</Typography>
                </Box>
                <Typography sx={{ fontSize: '0.9rem', mt: 0.5 }}>
                  {order.items.map((i) => `${i.quantity}× ${i.productName}`).join(' · ')}
                </Typography>
                <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary', mt: 0.25 }}>
                  {order.delivery.type === 'entrega' ? `Entrega: ${order.delivery.address}` : 'Retirada na loja'}
                </Typography>
                {paymentLine(order) && (
                  <Typography sx={{ fontSize: '0.85rem', mt: 0.25, fontWeight: order.payment?.status === 'na_entrega' ? 600 : 400 }}>
                    Pagamento: {paymentLine(order)}
                  </Typography>
                )}
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, justifyContent: { md: 'flex-end' }, flexWrap: 'wrap' }}>
                {order.acknowledgedAt ? (
                  <Typography sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: tokens.accent, fontWeight: 600, fontSize: '0.9rem' }}>
                    <CheckCircleOutlinedIcon fontSize="small" /> Confirmado às {time(order.acknowledgedAt)}
                  </Typography>
                ) : overdue ? (
                  <Typography
                    role="status"
                    sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: tokens.danger, fontWeight: 700, fontSize: '0.9rem' }}
                  >
                    <ReportProblemOutlinedIcon fontSize="small" /> Precisa de atenção · atrasado {clock(remaining)}
                  </Typography>
                ) : (
                  <Typography sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: tokens.warning, fontWeight: 600, fontSize: '0.9rem' }}>
                    <ScheduleIcon fontSize="small" /> Confirme em {clock(remaining)}
                  </Typography>
                )}
                {!order.acknowledgedAt && (
                  <Button
                    variant="contained"
                    color={overdue ? 'error' : 'primary'}
                    onClick={() => confirm(order.id)}
                    disabled={busy === order.id}
                  >
                    {busy === order.id ? 'Confirmando…' : 'Confirmar pedido'}
                  </Button>
                )}
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
