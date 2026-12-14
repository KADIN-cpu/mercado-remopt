import Box from '@mui/material/Box';

/** Preço no estilo de loja: "R$" e centavos menores, reais em destaque (R$ 27⁹⁰). */
export function Price({ cents, size = 'large' }: { cents: number; size?: 'large' | 'small' }) {
  const reais = Math.floor(cents / 100).toLocaleString('pt-BR');
  const centavos = String(cents % 100).padStart(2, '0');
  const big = size === 'large' ? '1.75rem' : '1.15rem';
  const small = size === 'large' ? '0.8rem' : '0.7rem';

  return (
    <Box
      component="span"
      aria-label={`R$ ${reais},${centavos}`}
      sx={{ display: 'inline-flex', alignItems: 'flex-start', lineHeight: 1, fontWeight: 500, color: 'text.primary' }}
    >
      <Box component="span" aria-hidden sx={{ fontSize: small, mt: '0.25em', mr: '2px' }}>
        R$
      </Box>
      <Box component="span" aria-hidden sx={{ fontSize: big }}>
        {reais}
      </Box>
      <Box component="span" aria-hidden sx={{ fontSize: small, mt: '0.25em' }}>
        {centavos}
      </Box>
    </Box>
  );
}
