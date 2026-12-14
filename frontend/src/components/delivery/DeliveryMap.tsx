import Box from '@mui/material/Box';
import type { LatLng } from '@/lib/api';
import { tokens } from '@/lib/theme';

/**
 * Mapa com o pino no endereço do cliente, enquadrando também a loja.
 * Usa o mapa do OpenStreetMap (gratuito, sem chave).
 */
export function DeliveryMap({ customer, store }: { customer: LatLng; store: LatLng }) {
  const pad = 0.006;
  const minLat = Math.min(customer.lat, store.lat) - pad;
  const maxLat = Math.max(customer.lat, store.lat) + pad;
  const minLng = Math.min(customer.lng, store.lng) - pad;
  const maxLng = Math.max(customer.lng, store.lng) + pad;

  const src =
    'https://www.openstreetmap.org/export/embed.html' +
    `?bbox=${minLng},${minLat},${maxLng},${maxLat}&layer=mapnik&marker=${customer.lat},${customer.lng}`;

  return (
    <Box sx={{ borderRadius: 1.5, overflow: 'hidden', border: `1px solid ${tokens.line}`, height: 180, bgcolor: tokens.imageBg }}>
      <iframe
        title="Mapa do endereço de entrega"
        src={src}
        width="100%"
        height="180"
        loading="lazy"
        style={{ border: 0, display: 'block' }}
      />
    </Box>
  );
}
