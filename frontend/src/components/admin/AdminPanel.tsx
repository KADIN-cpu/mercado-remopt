'use client';

import NotificationsOffOutlinedIcon from '@mui/icons-material/NotificationsOffOutlined';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import Alert from '@mui/material/Alert';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Skeleton from '@mui/material/Skeleton';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useState } from 'react';
import { enableSound, playNewOrder } from '@/lib/sound';
import { tokens } from '@/lib/theme';
import { useAppSelector } from '@/store/store';
import { DashboardTab } from './DashboardTab';
import { AttentionAlert, NewOrderBell } from './NewOrderBell';
import { OrdersTab } from './OrdersTab';
import { ProductsTab } from './ProductsTab';
import { ShippingTab } from './ShippingTab';
import { isOverdue, useOrderWatcher } from './useOrderWatcher';

type TabId = 'dashboard' | 'orders' | 'products' | 'shipping';

/** Painel do administrador. Só aparece para contas com papel "admin" (o backend também confere). */
export function AdminPanel() {
  const { user, status } = useAppSelector((state) => state.auth);

  if (status === 'loading') {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <Box sx={{ maxWidth: 520, mx: 'auto', px: 2, py: 8, textAlign: 'center' }}>
        <Typography variant="h1">Área do administrador</Typography>
        <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>
          {user ? 'Sua conta não tem acesso ao painel.' : 'Entre com a conta de administrador para acessar o painel.'}
        </Typography>
        <Button variant="contained" component={Link} href="/entrar">
          {user ? 'Entrar com outra conta' : 'Entrar'}
        </Button>
      </Box>
    );
  }

  return <AdminWorkspace />;
}

function AdminWorkspace() {
  const [tab, setTab] = useState<TabId>('dashboard');
  const [soundOn, setSoundOn] = useState(false);
  const watcher = useOrderWatcher();
  const pending = watcher.orders?.filter((o) => !o.acknowledgedAt).length ?? 0;
  const overdue = watcher.orders?.filter((o) => isOverdue(o, watcher.now)).length ?? 0;

  const turnOnSound = async () => {
    const ok = await enableSound();
    setSoundOn(ok);
    if (ok) playNewOrder(); // toca uma vez para confirmar que o som está funcionando
  };

  const goToOrders = () => {
    setTab('orders');
    watcher.dismissNewOrder();
    watcher.dismissAttention();
  };

  return (
    <Box sx={{ maxWidth: 1280, mx: 'auto', px: { xs: 2, md: 3 }, py: { xs: 2.5, md: 4 } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 2 }}>
        <Box>
          <Typography variant="h1">Painel do Mercadinho</Typography>
          <Typography color="text.secondary">Atualiza sozinho a cada 5 segundos.</Typography>
        </Box>
        <Button
          variant={soundOn ? 'outlined' : 'contained'}
          color={soundOn ? 'primary' : 'warning'}
          onClick={turnOnSound}
          startIcon={soundOn ? <VolumeUpOutlinedIcon /> : <NotificationsOffOutlinedIcon />}
        >
          {soundOn ? 'Som ativado (testar)' : 'Ativar som dos pedidos'}
        </Button>
      </Box>

      {!soundOn && (
        <Alert severity="info" sx={{ mb: 2 }}>
          O navegador só toca som depois de um clique. Clique em <strong>Ativar som dos pedidos</strong> para ouvir o sino quando
          chegar um pedido novo.
        </Alert>
      )}
      {watcher.error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {watcher.error}
        </Alert>
      )}

      <Tabs
        value={tab}
        onChange={(_e, value: TabId) => setTab(value)}
        variant="scrollable"
        allowScrollButtonsMobile
        sx={{ mb: 2.5, borderBottom: `1px solid ${tokens.line}`, '& .MuiTab-root': { textTransform: 'none', fontWeight: 600 } }}
      >
        <Tab value="dashboard" label="Visão geral" />
        <Tab
          value="orders"
          label={
            <Badge color={overdue > 0 ? 'error' : 'warning'} badgeContent={pending} sx={{ pr: pending > 0 ? 1.5 : 0 }}>
              Pedidos
            </Badge>
          }
        />
        <Tab value="products" label="Produtos" />
        <Tab value="shipping" label="Frete" />
      </Tabs>

      {tab === 'dashboard' &&
        (watcher.dashboard ? (
          <DashboardTab dashboard={{ ...watcher.dashboard, orders: { ...watcher.dashboard.orders, overdue } }} onOpenOrders={goToOrders} />
        ) : (
          <Skeleton variant="rounded" height={320} />
        ))}
      {tab === 'orders' &&
        (watcher.orders ? (
          <OrdersTab orders={watcher.orders} now={watcher.now} onAcknowledge={watcher.acknowledge} />
        ) : (
          <Skeleton variant="rounded" height={320} />
        ))}
      {tab === 'products' && <ProductsTab />}
      {tab === 'shipping' && <ShippingTab />}

      <NewOrderBell alert={watcher.newOrderAlert} onClose={watcher.dismissNewOrder} onView={goToOrders} />
      <AttentionAlert order={watcher.attentionAlert} onClose={watcher.dismissAttention} onView={goToOrders} />
    </Box>
  );
}
