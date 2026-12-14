import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { tokens } from '@/lib/theme';

/** Moldura das telas de entrar e cadastrar: cartão branco centralizado. */
export function AuthCard({ title, subtitle, width = 420, children }: { title: string; subtitle?: string; width?: number; children: ReactNode }) {
  return (
    <Box sx={{ px: 2, py: { xs: 3, md: 6 }, display: 'flex', justifyContent: 'center' }}>
      <Box
        sx={{
          width: '100%',
          maxWidth: width,
          bgcolor: 'background.paper',
          border: `1px solid ${tokens.line}`,
          borderRadius: 2,
          p: { xs: 2.5, sm: 4 },
        }}
      >
        <Typography variant="h1">{title}</Typography>
        {subtitle && (
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
        <Box sx={{ mt: 3 }}>{children}</Box>
      </Box>
    </Box>
  );
}

export function OrDivider() {
  return (
    <Divider sx={{ my: 2.5, color: 'text.secondary', fontSize: '0.8rem' }}>ou</Divider>
  );
}
