'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import QRCode from 'qrcode';
import { useEffect, useMemo, useState } from 'react';
import { formatCents } from '@/lib/format';
import { simulatedPixPayload } from '@/lib/payment';

/** Tela do Pix de SIMULAÇÃO: QR Code, "copia e cola" e um botão que finge a confirmação do banco. */
export function PixDialog({
  open,
  totalCents,
  reference,
  submitting,
  onConfirm,
  onClose,
}: {
  open: boolean;
  totalCents: number;
  /** Código da cobrança, gerado no clique que abre a tela. */
  reference: string;
  submitting: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const payload = useMemo(() => simulatedPixPayload(totalCents, reference), [totalCents, reference]);
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    QRCode.toDataURL(payload, { width: 220, margin: 1 }).then((url) => !cancelled && setQr(url));
    return () => {
      cancelled = true;
    };
  }, [open, payload]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Pagar com Pix</DialogTitle>
      <DialogContent sx={{ textAlign: 'center' }}>
        <Alert severity="warning" sx={{ mb: 2, textAlign: 'left' }}>
          Simulação: este QR Code não é um Pix de verdade e nenhum banco consegue pagá-lo.
        </Alert>
        <Typography color="text.secondary">Valor</Typography>
        <Typography sx={{ fontSize: '1.8rem', fontWeight: 700 }}>{formatCents(totalCents)}</Typography>
        <Box sx={{ my: 2, display: 'grid', placeItems: 'center', minHeight: 220 }}>
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} width={220} height={220} alt="QR Code do Pix de simulação" />
          ) : (
            <CircularProgress />
          )}
        </Box>
        <TextField
          label="Pix copia e cola"
          value={payload}
          fullWidth
          multiline
          minRows={2}
          slotProps={{ htmlInput: { readOnly: true, style: { fontSize: '0.75rem' } } }}
        />
        <Button onClick={copy} size="small" sx={{ mt: 1 }}>
          {copied ? 'Código copiado!' : 'Copiar código'}
        </Button>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, flexDirection: 'column', gap: 1, '& > :not(style) ~ :not(style)': { ml: 0 } }}>
        <Button
          variant="contained"
          size="large"
          fullWidth
          onClick={onConfirm}
          disabled={submitting}
          startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
        >
          {submitting ? 'Confirmando…' : 'Simular pagamento confirmado'}
        </Button>
        <Button fullWidth color="inherit" onClick={onClose} disabled={submitting}>
          Voltar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
