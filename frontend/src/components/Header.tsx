'use client';

import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SearchIcon from '@mui/icons-material/Search';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Divider from '@mui/material/Divider';
import InputBase from '@mui/material/InputBase';
import ListItemIcon from '@mui/material/ListItemIcon';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { fonts, tokens } from '@/lib/theme';
import { logout } from '@/store/authSlice';
import { selectCartCount } from '@/store/cartSlice';
import { useAppDispatch, useAppSelector } from '@/store/store';
import { openCart, setSearch } from '@/store/uiSlice';
import { UserAvatar } from './UserAvatar';

const headerButtonSx = {
  color: '#FFFFFF',
  px: 1.25,
  py: 0.75,
  borderRadius: 1,
  border: '1px solid transparent',
  '&:hover, &.Mui-focusVisible': { borderColor: 'rgba(255,255,255,0.6)' },
};

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const cartCount = useAppSelector(selectCartCount);
  const search = useAppSelector((state) => state.ui.search);
  const { user, status } = useAppSelector((state) => state.auth);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    if (pathname !== '/') router.push('/');
  };

  const signOut = async () => {
    setMenuAnchor(null);
    await dispatch(logout());
    router.push('/');
  };

  return (
    <Box component="header" sx={{ bgcolor: tokens.header, color: '#FFFFFF' }}>
      <Box
        sx={{
          maxWidth: 1280,
          mx: 'auto',
          px: { xs: 2, md: 3 },
          py: 1.25,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr auto', md: 'auto 1fr auto' },
          gridTemplateAreas: { xs: '"logo actions" "search search"', md: '"logo search actions"' },
          alignItems: 'center',
          columnGap: { xs: 1, md: 3 },
          rowGap: 1.25,
        }}
      >
        <Link href="/" style={{ gridArea: 'logo', color: 'inherit', textDecoration: 'none' }}>
          <Typography component="span" sx={{ fontFamily: fonts.logo, fontStyle: 'italic', fontSize: '1.6rem', fontWeight: 500 }}>
            Mercadinho
          </Typography>
        </Link>

        <Box
          component="form"
          role="search"
          onSubmit={submitSearch}
          sx={{ gridArea: 'search', display: 'flex', bgcolor: '#FFFFFF', borderRadius: 1.5, overflow: 'hidden', '&:focus-within': { outline: `3px solid ${tokens.accent}` } }}
        >
          <InputBase
            value={search}
            onChange={(event) => dispatch(setSearch(event.target.value))}
            placeholder="Buscar no Mercadinho"
            inputProps={{ 'aria-label': 'Buscar produtos' }}
            sx={{ flex: 1, px: 1.5, py: 0.6, fontSize: '0.95rem' }}
          />
          <ButtonBase type="submit" aria-label="Buscar" sx={{ px: 2, bgcolor: tokens.accent, color: '#FFFFFF', '&:hover': { bgcolor: tokens.accentDark } }}>
            <SearchIcon />
          </ButtonBase>
        </Box>

        <Box sx={{ gridArea: 'actions', display: 'flex', alignItems: 'center', gap: { xs: 0.5, md: 1 } }}>
          {status === 'loading' ? (
            <Box sx={{ width: 96 }} />
          ) : user ? (
            <>
              <ButtonBase
                sx={{ ...headerButtonSx, gap: 1 }}
                onClick={(event) => setMenuAnchor(event.currentTarget)}
                aria-haspopup="menu"
                aria-label="Abrir menu da conta"
              >
                <UserAvatar user={user} size={30} />
                <Box sx={{ textAlign: 'left', display: { xs: 'none', sm: 'block' } }}>
                  <Typography sx={{ fontSize: '0.72rem', opacity: 0.85, lineHeight: 1.2 }}>Olá, {user.firstName}</Typography>
                  <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, lineHeight: 1.2 }}>Sua conta</Typography>
                </Box>
              </ButtonBase>
              <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
                <Box sx={{ px: 2, py: 1, display: 'flex', gap: 1.5, alignItems: 'center' }}>
                  <UserAvatar user={user} size={40} />
                  <Box>
                    <Typography sx={{ fontWeight: 700 }}>
                      {user.firstName} {user.lastName}
                    </Typography>
                    <Typography sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>{user.email}</Typography>
                  </Box>
                </Box>
                <Divider />
                {user.role === 'admin' && (
                  <MenuItem component={Link} href="/admin" onClick={() => setMenuAnchor(null)}>
                    <ListItemIcon>
                      <DashboardOutlinedIcon fontSize="small" />
                    </ListItemIcon>
                    Painel do administrador
                  </MenuItem>
                )}
                <MenuItem component={Link} href="/historico" onClick={() => setMenuAnchor(null)}>
                  <ListItemIcon>
                    <ReceiptLongOutlinedIcon fontSize="small" />
                  </ListItemIcon>
                  Histórico de compras
                </MenuItem>
                <MenuItem onClick={signOut}>
                  <ListItemIcon>
                    <LogoutIcon fontSize="small" />
                  </ListItemIcon>
                  Sair
                </MenuItem>
              </Menu>
            </>
          ) : (
            <ButtonBase component={Link} href="/entrar" sx={{ ...headerButtonSx, gap: 0.75 }}>
              <PersonOutlinedIcon />
              <Box sx={{ textAlign: 'left', display: { xs: 'none', sm: 'block' } }}>
                <Typography sx={{ fontSize: '0.72rem', opacity: 0.85, lineHeight: 1.2 }}>Olá, faça seu login</Typography>
                <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, lineHeight: 1.2 }}>Entrar ou cadastrar</Typography>
              </Box>
            </ButtonBase>
          )}

          {user?.role === 'admin' && (
            <ButtonBase component={Link} href="/admin" sx={{ ...headerButtonSx, gap: 0.75, bgcolor: 'rgba(255,255,255,0.12)' }}>
              <DashboardOutlinedIcon fontSize="small" />
              <Typography sx={{ fontSize: '0.85rem', fontWeight: 700 }}>Painel</Typography>
            </ButtonBase>
          )}

          <ButtonBase component={Link} href="/historico" sx={{ ...headerButtonSx, display: { xs: 'none', md: 'block' }, textAlign: 'left' }}>
            <Typography sx={{ fontSize: '0.72rem', opacity: 0.85, lineHeight: 1.2 }}>Histórico</Typography>
            <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, lineHeight: 1.2 }}>de compras</Typography>
          </ButtonBase>

          <ButtonBase onClick={() => dispatch(openCart())} sx={{ ...headerButtonSx, gap: 0.75 }} aria-label={`Abrir carrinho, ${cartCount} itens`}>
            <Badge badgeContent={cartCount} color="primary" max={99} showZero sx={{ '& .MuiBadge-badge': { fontWeight: 700 } }}>
              <ShoppingCartOutlinedIcon sx={{ fontSize: 30 }} />
            </Badge>
            <Typography sx={{ fontSize: '0.9rem', fontWeight: 700, display: { xs: 'none', sm: 'block' } }}>Carrinho</Typography>
          </ButtonBase>
        </Box>
      </Box>
    </Box>
  );
}
