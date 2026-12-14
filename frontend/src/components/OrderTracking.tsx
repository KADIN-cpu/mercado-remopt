'use client';

import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ApiError, api, type Order } from '@/lib/api';
import { formatCents, formatOrderNumber } from '@/lib/format';
import { PAYMENT_LABELS } from '@/lib/payment';
import { tokens } from '@/lib/theme';
import { ProductArt } from './ProductArt';

const hour = (date: Date) => date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const addMinutes = (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60_000);

interface Step {
  label: string;
  at: Date;
}

/** Etapas estimadas do pedido (simulação a partir da hora da compra e da previsão). */
function buildSteps(order: Order, preparationMinutes: number): Step[] {
  const created = new Date(order.createdAt);
  const ready = order.estimatedReadyAt ? new Date(order.estimatedReadyAt) : addMinutes(created, preparationMinutes);
  const separated = new Date(Math.min(addMinutes(created, preparationMinutes).getTime(), ready.getTime()));
  return order.delivery.type === 'entrega'
    ? [
        { label: 'Pedido recebido', at: created },
        { label: 'Separando os produtos', at: addMinutes(created, 1) },
        { label: 'Saiu para entrega', at: separated },
        { label: 'Entregue', at: ready },
      ]
    : [
        { label: 'Pedido recebido', at: created },
        { label: 'Separando os produtos', at: addMinutes(created, 1) },
        { label: 'Pronto para retirada', at: ready },
      ];
}

function paymentSummary(order: Order): string {
  const p = order.payment;
  if (!p) return 'Forma de pagamento não informada';
  const label = PAYMENT_LABELS[p.method];
  if (p.method === 'pix') return 'Pago com Pix';
  if (p.method === 'credito' || p.method === 'debito') return `Pago no ${label.toLowerCase()} · ${p.cardBrand} final ${p.cardLast4}`;
  if (p.method === 'entrega_dinheiro') {
    if (p.changeCents !== null && p.cashGivenCents !== null) {
      return `Pagar ${formatCents(order.totalCents)} em dinheiro na entrega · troco de ${formatCents(p.changeCents)} (para ${formatCents(p.cashGivenCents)})`;
    }
    return `Pagar ${formatCents(order.totalCents)} em dinheiro na entrega · sem troco`;
  }
  return `${label}: pagar ${formatCents(order.totalCents)} na maquininha`;
}

/** Tela depois do pagamento: confirmação, previsão de chegada e resumo do pedido. */
export function OrderTracking() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [order, setOrder] = useState<Order | null>(null);
  const [preparationMinutes, setPreparationMinutes] = useState(20);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    Promise.all([api.getOrder(id), api.shippingRules().catch(() => null)])
      .then(([found, rules]) => {
        setOrder(found);
        if (rules) setPreparationMinutes(rules.preparationMinutes);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Não foi possível carregar o pedido.'));
  }, [id]);

  // Atualiza a etapa atual a cada 30 segundos.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  if (error) {
    return (
      <Box sx={{ maxWidth: 720, mx: 'auto', px: 2, py: 5 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }
  if (!order) {
    return (
      <Box sx={{ maxWidth: 720, mx: 'auto', px: 2, py: 5 }}>
        <Skeleton variant="rounded" height={420} />
      </Box>
    );
  }

  const isDelivery = order.delivery.type === 'entrega';
  const steps = buildSteps(order, preparationMinutes);
  const ready = steps[steps.length - 1].at;
  const current = steps.reduce((index, step, i) => (now >= step.at.getTime() ? i : index), 0);
  const minutesLeft = Math.max(0, Math.round((ready.getTime() - now) / 60_000));
  const card = { bgcolor: 'background.paper', border: `1px solid ${tokens.line}`, borderRadius: 2, p: { xs: 2, sm: 3 } };

  return (
    <Box sx={{ maxWidth: 720, mx: 'auto', px: { xs: 2, md: 3 }, py: { xs: 3, md: 5 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ ...card, textAlign: 'center' }}>
        <CheckCircleIcon sx={{ fontSize: 56, color: tokens.accent }} />
        <Typography variant="h1" sx={{ mt: 1 }}>
          {order.payment?.status === 'pago' ? 'Pagamento aprovado!' : 'Pedido confirmado!'}
        </Typography>
        <Typography color="text.secondary">Pedido {formatOrderNumber(order.id)}</Typography>

        <Box sx={{ mt: 3, p: 2, borderRadius: 2, bgcolor: '#EAF5EE' }}>
          <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary' }}>
            {isDelivery ? 'Previsão de chegada' : 'Pronto para retirar a partir de'}
          </Typography>
          <Typography sx={{ fontSize: '2.6rem', fontWeight: 700, lineHeight: 1.1, color: tokens.accentDark }}>
            {hour(ready)}
          </Typography>
          <Typography sx={{ fontSize: '0.9rem' }}>
            {minutesLeft > 0
              ? `em cerca de ${minutesLeft} min · entre ${hour(addMinutes(ready, -5))} e ${hour(addMinutes(ready, 10))}`
              : isDelivery
                ? 'Deve chegar a qualquer momento.'
                : 'Seu pedido já pode estar pronto.'}
          </Typography>
        </Box>
      </Box>

      <Box sx={card}>
        <Typography variant="h2" sx={{ mb: 2 }}>
          Acompanhe
        </Typography>
        <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {steps.map((step, i) => {
            const done = i <= current;
            return (
              <Box component="li" key={step.label} sx={{ display: 'grid', gridTemplateColumns: '28px 1fr auto', gap: 1.5, alignItems: 'start', pb: i < steps.length - 1 ? 2 : 0, position: 'relative' }}>
                <Box
                  aria-hidden
                  sx={{
                    width: 20,
                    height: 20,
                    mt: 0.25,
                    borderRadius: '50%',
                    border: `3px solid ${done ? tokens.accent : tokens.line}`,
                    bgcolor: i === current ? tokens.accent : 'background.paper',
                    '&::after': i < steps.length - 1 ? { content: '""', position: 'absolute', left: 9, top: 24, bottom: 0, width: 2, bgcolor: i < current ? tokens.accent : tokens.line } : undefined,
                  }}
                />
                <Typography sx={{ fontWeight: i === current ? 700 : 400, color: done ? 'text.primary' : 'text.secondary' }}>
                  {step.label}
                  {i === current && <Box component="span" sx={{ color: tokens.accent, fontWeight: 600 }}> · agora</Box>}
                </Typography>
                <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>
                  {i === 0 ? '' : '~'}{hour(step.at)}
                </Typography>
              </Box>
            );
          })}
        </Box>
        <Typography sx={{ mt: 2, fontSize: '0.75rem', color: 'text.secondary' }}>
          Horários estimados pela distância e pelo tempo de separação (simulação).
        </Typography>
      </Box>

      <Box sx={card}>
        <Typography variant="h2" sx={{ mb: 1.5 }}>
          Resumo
        </Typography>
        <Typography sx={{ fontSize: '0.9rem' }}>
          <strong>Pagamento:</strong> {paymentSummary(order)}
        </Typography>
        <Typography sx={{ fontSize: '0.9rem', mt: 0.5 }}>
          <strong>{isDelivery ? 'Entrega' : 'Retirada'}:</strong>{' '}
          {isDelivery ? order.delivery.address : 'na loja, Praça da Sé, São Paulo'}
        </Typography>

        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, mt: 2 }}>
          {order.items.map((item) => (
            <Box component="li" key={item.productId} sx={{ display: 'grid', gridTemplateColumns: '44px 1fr auto', gap: 1.5, alignItems: 'center', py: 1, borderTop: `1px solid ${tokens.line}` }}>
              <Box sx={{ bgcolor: tokens.imageBg, borderRadius: 1, display: 'grid', placeItems: 'center', height: 44 }}>
                <ProductArt name={item.productName} size={38} />
              </Box>
              <Typography sx={{ fontSize: '0.9rem' }}>
                {item.quantity}× {item.productName}
              </Typography>
              <Typography sx={{ fontSize: '0.9rem', fontWeight: 600 }}>{formatCents(item.subtotalCents)}</Typography>
            </Box>
          ))}
        </Box>
        <Box sx={{ borderTop: `1px solid ${tokens.line}`, pt: 1.5, mt: 0.5, display: 'grid', gridTemplateColumns: '1fr auto', rowGap: 0.5, fontSize: '0.9rem' }}>
          <Typography sx={{ fontSize: 'inherit' }}>Itens</Typography>
          <Typography sx={{ fontSize: 'inherit' }}>{formatCents(order.itemsSubtotalCents)}</Typography>
          <Typography sx={{ fontSize: 'inherit' }}>Frete</Typography>
          <Typography sx={{ fontSize: 'inherit' }}>{order.shippingCents === 0 ? 'Grátis' : formatCents(order.shippingCents)}</Typography>
          <Typography sx={{ fontWeight: 700 }}>Total</Typography>
          <Typography sx={{ fontWeight: 700 }}>{formatCents(order.totalCents)}</Typography>
          {order.payment?.changeCents !== null && order.payment?.changeCents !== undefined && (
            <>
              <Typography sx={{ fontSize: 'inherit', color: tokens.accentDark }}>Troco</Typography>
              <Typography sx={{ fontSize: 'inherit', color: tokens.accentDark, fontWeight: 600 }}>{formatCents(order.payment.changeCents)}</Typography>
            </>
          )}
        </Box>
      </Box>

      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
        <Button variant="contained" component={Link} href="/">
          Continuar comprando
        </Button>
        <Button variant="outlined" component={Link} href="/historico">
          Ver histórico
        </Button>
      </Box>
    </Box>
  );
}
