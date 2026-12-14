'use client';

import Box from '@mui/material/Box';
import { tokens } from '@/lib/theme';

/**
 * Link "Pular para o conteúdo": fica escondido e só aparece quando recebe foco pelo Tab.
 * Quem navega pelo teclado pula o cabeçalho e vai direto para o conteúdo da página.
 */
export function SkipLink() {
  return (
    <Box
      component="a"
      href="#conteudo"
      sx={{
        position: 'absolute',
        left: 16,
        top: -100,
        zIndex: 2000,
        px: 2,
        py: 1,
        bgcolor: tokens.ink,
        color: '#FFFFFF',
        fontWeight: 600,
        borderRadius: 1,
        textDecoration: 'none',
        '&:focus': { top: 16, outline: `3px solid ${tokens.accent}`, outlineOffset: 2 },
      }}
    >
      Pular para o conteúdo
    </Box>
  );
}
