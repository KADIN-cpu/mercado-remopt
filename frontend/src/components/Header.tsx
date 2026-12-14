'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { fonts, tokens } from '@/lib/theme';
import { selectCartCount } from '@/store/cartSlice';
import { useAppSelector } from '@/store/store';

const links = [
  { href: '/', label: 'Produtos' },
  { href: '/historico', label: 'Histórico' },
];

export function Header() {
  const pathname = usePathname();
  const cartCount = useAppSelector(selectCartCount);

  return (
    <Box component="header" sx={{ borderBottom: `1px solid ${tokens.line}` }}>
      <Box
        sx={{
          maxWidth: 1200,
          mx: 'auto',
          px: { xs: 2, md: 4 },
          py: 2,
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 2,
          flexWrap: 'wrap',
        }}
      >
        <Link href="/" style={{ color: 'inherit', textDecoration: 'none' }}>
          <Typography component="span" sx={{ fontFamily: fonts.display, fontStyle: 'italic', fontSize: '1.6rem' }}>
            Mercadinho
          </Typography>
        </Link>

        <Box component="nav" aria-label="Principal" sx={{ display: 'flex', gap: { xs: 2, sm: 3 }, alignItems: 'baseline' }}>
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                style={{
                  fontFamily: fonts.mono,
                  fontSize: '0.78rem',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: tokens.ink,
                  textDecoration: active ? 'underline' : 'none',
                  textUnderlineOffset: 6,
                }}
              >
                {link.label}
              </Link>
            );
          })}
          <Typography component="span" sx={{ fontFamily: fonts.mono, fontSize: '0.78rem', color: 'text.secondary' }}>
            Carrinho ({cartCount})
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
