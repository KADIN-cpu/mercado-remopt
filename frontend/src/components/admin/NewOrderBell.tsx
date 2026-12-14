'use client';

import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Slide from '@mui/material/Slide';
import Snackbar from '@mui/material/Snackbar';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import { keyframes } from '@mui/material/styles';
import type { Order } from '@/lib/api';
import { formatCents, formatOrderNumber } from '@/lib/format';
import { tokens } from '@/lib/theme';
import type { NewOrderAlert } from './useOrderWatcher';

// Sino balançando, como um sino de balcão.
const ring = keyframes`
  0%, 100% { transform: rotate(0); }
  10%, 30%, 50% { transform: rotate(18deg); }
  20%, 40%, 60% { transform: rotate(-18deg); }
  70% { transform: rotate(0); }
`;

const cardSx = {
  display: 'flex',
  alignItems: 'center',
  gap: 1.5,
  p: 1.75,
  pr: 1,
  borderRadius: 2,
  color: '#FFFFFF',
  boxShadow: '0 12px 32px rgba(0,0,0,0.25)',
  minWidth: { xs: 'auto', sm: 380 },
};

/** Notificação de pedido novo: sino animado, número, total e botão para ver. */
export function NewOrderBell({ alert, onClose, onView }: { alert: NewOrderAlert | null; onClose: () => void; onView: () => void }) {
  return (
    <Snackbar
      key={alert?.key}
      open={alert !== null}
      onClose={(_e, reason) => reason !== 'clickaway' && onClose()}
      autoHideDuration={15000}
      anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      // Abaixo do cabeçalho, para não cobrir a busca e o carrinho.
      sx={{ top: { xs: 120, md: 80 } }}
      slots={{ transition: Slide }}
      slotProps={{ transition: { direction: 'left' } as object }}
    >
      <Box role="alert" sx={{ ...cardSx, bgcolor: tokens.header }}>
        <Box
          sx={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            bgcolor: '#F2B705',
            color: tokens.header,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <NotificationsActiveIcon
            sx={{
              transformOrigin: 'top center',
              animation: `${ring} 1.2s ease-in-out 3`,
              '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
            }}
          />
        </Box>
        {alert && (
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontWeight: 700 }}>Novo pedido chegou!</Typography>
            <Typography sx={{ fontSize: '0.9rem', opacity: 0.9 }}>
              Pedido {formatOrderNumber(alert.order.id)} · {formatCents(alert.order.totalCents)} ·{' '}
              {alert.order.delivery.type === 'entrega' ? 'entrega' : 'retirada'}
            </Typography>
          </Box>
        )}
        <Button onClick={onView} sx={{ color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.5)' }}>
          Ver pedido
        </Button>
        <IconButton onClick={onClose} aria-label="Fechar notificação" sx={{ color: '#FFFFFF' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>
    </Snackbar>
  );
}

/** Aviso de pedido que passou de 5 minutos sem confirmação. */
export function AttentionAlert({ order, onClose, onView }: { order: Order | null; onClose: () => void; onView: () => void }) {
  return (
    <Snackbar
      key={order?.id}
      open={order !== null}
      onClose={(_e, reason) => reason !== 'clickaway' && onClose()}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
    >
      <Box role="alert" sx={{ ...cardSx, bgcolor: tokens.danger }}>
        <ReportProblemOutlinedIcon />
        {order && (
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontWeight: 700 }}>Pedido precisa de atenção</Typography>
            <Typography sx={{ fontSize: '0.9rem', opacity: 0.95 }}>
              {formatOrderNumber(order.id)} está esperando há mais de 5 minutos sem confirmação.
            </Typography>
          </Box>
        )}
        <Button onClick={onView} sx={{ color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.6)' }}>
          Resolver
        </Button>
        <IconButton onClick={onClose} aria-label="Fechar aviso" sx={{ color: '#FFFFFF' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>
    </Snackbar>
  );
}
