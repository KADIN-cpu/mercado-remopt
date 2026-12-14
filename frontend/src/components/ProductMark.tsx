import Box from '@mui/material/Box';
import { fonts, tokens } from '@/lib/theme';

/**
 * Ilustração tipográfica do produto, como uma etiqueta de mercearia:
 * as duas primeiras letras do nome e a embalagem (5 kg, 500 ml...).
 */
export function ProductMark({ id, name, soldOut }: { id: number; name: string; soldOut?: boolean }) {
  const monogram = name.trim().slice(0, 2);
  const unit = name.match(/(\d+(?:[.,]\d+)?\s?(?:kg|g|ml|l))$/i)?.[1];

  return (
    <Box
      aria-hidden
      sx={{
        position: 'relative',
        width: 64,
        height: 64,
        flexShrink: 0,
        bgcolor: tokens.tint[id % tokens.tint.length],
        border: `1px solid ${tokens.line}`,
        display: 'grid',
        placeItems: 'center',
        opacity: soldOut ? 0.45 : 1,
        filter: soldOut ? 'grayscale(1)' : 'none',
      }}
    >
      <Box component="span" sx={{ fontFamily: fonts.display, fontStyle: 'italic', fontSize: '1.7rem', lineHeight: 1 }}>
        {monogram}
      </Box>
      {unit && (
        <Box
          component="span"
          sx={{ position: 'absolute', bottom: 3, right: 5, fontFamily: fonts.mono, fontSize: '0.6rem', color: tokens.muted }}
        >
          {unit}
        </Box>
      )}
    </Box>
  );
}
