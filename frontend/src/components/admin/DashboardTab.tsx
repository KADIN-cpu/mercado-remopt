'use client';

import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import type { Dashboard } from '@/lib/api';
import { formatCents } from '@/lib/format';
import { tokens } from '@/lib/theme';

/** Bloco com um número em destaque (o painel usa números, não gráficos). */
function StatTile({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: 'danger' }) {
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: `1px solid ${tone === 'danger' ? tokens.danger : tokens.line}`,
        borderRadius: 2,
        p: 2,
      }}
    >
      <Typography sx={{ fontSize: '0.8rem', color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {tone === 'danger' && <ReportProblemOutlinedIcon sx={{ fontSize: 16, color: tokens.danger }} />}
        {label}
      </Typography>
      <Typography sx={{ fontSize: '1.9rem', fontWeight: 700, lineHeight: 1.2, mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </Typography>
      {hint && <Typography sx={{ fontSize: '0.8rem', color: 'text.secondary', mt: 0.25 }}>{hint}</Typography>}
    </Box>
  );
}

export function DashboardTab({ dashboard, onOpenOrders }: { dashboard: Dashboard; onOpenOrders: () => void }) {
  const { orders, revenue, products } = dashboard;
  const averageCents = orders.total > 0 ? Math.round(revenue.totalCents / orders.total) : 0;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {orders.overdue > 0 && (
        <Box
          role="alert"
          sx={{
            border: `1px solid ${tokens.danger}`,
            bgcolor: '#FDECEA',
            borderRadius: 2,
            p: 2,
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            flexWrap: 'wrap',
          }}
        >
          <ReportProblemOutlinedIcon sx={{ color: tokens.danger }} />
          <Typography sx={{ flex: 1, fontWeight: 600 }}>
            {orders.overdue === 1
              ? '1 pedido está esperando há mais de 5 minutos e precisa de atenção.'
              : `${orders.overdue} pedidos estão esperando há mais de 5 minutos e precisam de atenção.`}
          </Typography>
          <Button variant="contained" color="error" onClick={onOpenOrders}>
            Ver pedidos
          </Button>
        </Box>
      )}

      <Box>
        <Typography variant="h2" sx={{ mb: 1.5 }}>
          Hoje
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 1.5 }}>
          <StatTile label="Pedidos hoje" value={orders.today} />
          <StatTile label="Faturamento hoje" value={formatCents(revenue.todayCents)} />
          <StatTile label="Aguardando confirmação" value={orders.pending} hint="Pedidos novos ainda não confirmados" />
          <StatTile
            label="Precisam de atenção"
            value={orders.overdue}
            hint="Mais de 5 min sem confirmação"
            tone={orders.overdue > 0 ? 'danger' : undefined}
          />
        </Box>
      </Box>

      <Box>
        <Typography variant="h2" sx={{ mb: 1.5 }}>
          Desde o início
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 1.5 }}>
          <StatTile label="Total de pedidos" value={orders.total} />
          <StatTile label="Faturamento total" value={formatCents(revenue.totalCents)} hint="Itens + frete" />
          <StatTile label="Ticket médio" value={formatCents(averageCents)} />
          <StatTile label="Produtos" value={products.total} hint={`${products.outOfStock} esgotado(s)`} />
        </Box>
      </Box>

      <Box sx={{ bgcolor: 'background.paper', border: `1px solid ${tokens.line}`, borderRadius: 2, p: 2 }}>
        <Typography variant="h3">Estoque baixo (até 5 unidades)</Typography>
        {products.lowStock.length === 0 ? (
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Nenhum produto com estoque baixo.
          </Typography>
        ) : (
          <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 1 }}>
            {products.lowStock.map((product) => (
              <Box
                component="li"
                key={product.id}
                sx={{ display: 'flex', justifyContent: 'space-between', py: 1, '& + &': { borderTop: `1px solid ${tokens.line}` } }}
              >
                <Typography>{product.name}</Typography>
                <Typography sx={{ fontWeight: 700, color: tokens.warning }}>
                  {product.stock} {product.stock === 1 ? 'unidade' : 'unidades'}
                </Typography>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
}
