import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import { fonts, tokens } from '@/lib/theme';

interface Props {
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  label: string;
}

/** Seletor de quantidade [−] 2 [+] que nunca sai do intervalo min..max. */
export function QuantityStepper({ value, min = 1, max, onChange, disabled, label }: Props) {
  const buttonSx = {
    width: 34,
    height: 34,
    fontFamily: fonts.mono,
    fontSize: '1rem',
    color: tokens.ink,
    '&.Mui-disabled': { color: tokens.line },
    '&:hover': { bgcolor: 'rgba(29, 26, 21, 0.06)' },
    '&.Mui-focusVisible': { outline: `2px solid ${tokens.accent}`, outlineOffset: -2 },
  };

  return (
    <Box
      role="group"
      aria-label={label}
      sx={{ display: 'inline-flex', alignItems: 'center', border: `1px solid ${tokens.line}`, bgcolor: tokens.surface }}
    >
      <ButtonBase
        sx={buttonSx}
        disabled={disabled || value <= min}
        onClick={() => onChange(value - 1)}
        aria-label="Diminuir quantidade"
      >
        −
      </ButtonBase>
      <Box
        component="output"
        aria-live="polite"
        sx={{ minWidth: 32, textAlign: 'center', fontFamily: fonts.mono, fontSize: '0.9rem' }}
      >
        {value}
      </Box>
      <ButtonBase
        sx={buttonSx}
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
        aria-label="Aumentar quantidade"
      >
        +
      </ButtonBase>
    </Box>
  );
}
