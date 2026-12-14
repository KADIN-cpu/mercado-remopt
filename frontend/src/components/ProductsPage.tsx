'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import Snackbar from '@mui/material/Snackbar';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useEffect, useMemo, useState } from 'react';
import type { Product } from '@/lib/api';
import { tokens } from '@/lib/theme';
import { fetchProducts } from '@/store/productsSlice';
import { useAppDispatch, useAppSelector } from '@/store/store';
import { openCart } from '@/store/uiSlice';
import { ProductCard } from './ProductCard';

/** Esconde da tela, mas mantém para leitores de tela. */
const visuallyHidden = {
  position: 'absolute',
  // Em px de propósito: no sx do MUI, width: 1 significa 100%.
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
} as const;

type Sort = 'name' | 'price-asc' | 'price-desc';

// Busca sem diferenciar acentos e maiúsculas: "acucar" encontra "Açúcar".
const normalize = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

const sorters: Record<Sort, (a: Product, b: Product) => number> = {
  name: (a, b) => a.name.localeCompare(b.name, 'pt-BR'),
  'price-asc': (a, b) => a.priceCents - b.priceCents,
  'price-desc': (a, b) => b.priceCents - a.priceCents,
};

export function ProductsPage() {
  const dispatch = useAppDispatch();
  const { items: products, error } = useAppSelector((state) => state.products);
  const search = useAppSelector((state) => state.ui.search);
  const [sort, setSort] = useState<Sort>('name');
  const [hideSoldOut, setHideSoldOut] = useState(false);
  const [added, setAdded] = useState<string | null>(null);

  useEffect(() => {
    dispatch(fetchProducts());
  }, [dispatch]);

  const visible = useMemo(() => {
    const term = normalize(search.trim());
    return (products ?? [])
      .filter((p) => normalize(p.name).includes(term))
      .filter((p) => !hideSoldOut || p.stock > 0)
      .toSorted(sorters[sort]);
  }, [products, search, hideSoldOut, sort]);

  return (
    <Box sx={{ maxWidth: 1280, mx: 'auto', px: { xs: 2, md: 3 }, py: { xs: 2.5, md: 4 } }}>
      {/* Título da página para leitores de tela (o layout de loja não mostra um título visível). */}
      <Typography variant="h1" sx={visuallyHidden}>
        Produtos do Mercadinho
      </Typography>
      <Box
        sx={{
          bgcolor: 'background.paper',
          border: `1px solid ${tokens.line}`,
          borderRadius: 2,
          px: 2,
          py: 1.5,
          mb: 2.5,
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          flexWrap: 'wrap',
        }}
      >
        <Typography sx={{ flex: 1, minWidth: 200 }}>
          {products ? (
            <>
              <strong>{visible.length}</strong> {visible.length === 1 ? 'produto' : 'produtos'}
              {search.trim() && (
                <>
                  {' '}
                  para <strong>“{search.trim()}”</strong>
                </>
              )}
            </>
          ) : (
            'Carregando produtos…'
          )}
        </Typography>
        <FormControlLabel
          control={<Checkbox size="small" checked={hideSoldOut} onChange={(e) => setHideSoldOut(e.target.checked)} />}
          label="Ocultar esgotados"
        />
        <TextField select label="Ordenar por" value={sort} onChange={(e) => setSort(e.target.value as Sort)} sx={{ minWidth: 180 }}>
          <MenuItem value="name">Nome (A–Z)</MenuItem>
          <MenuItem value="price-asc">Menor preço</MenuItem>
          <MenuItem value="price-desc">Maior preço</MenuItem>
        </TextField>
      </Box>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => dispatch(fetchProducts())}>
              Tentar de novo
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <Box
        component="section"
        aria-label="Produtos"
        sx={{
          display: 'grid',
          // 2 colunas no celular, como as lojas online; no computador, quantas couberem.
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(auto-fill, minmax(230px, 1fr))' },
          gap: { xs: 1.25, sm: 2 },
        }}
      >
        {!products && !error &&
          Array.from({ length: 8 }, (_, i) => (
            <Box key={i} sx={{ bgcolor: 'background.paper', borderRadius: 2, p: 2, border: `1px solid ${tokens.line}` }}>
              <Skeleton variant="rounded" height={180} />
              <Skeleton sx={{ mt: 1.5 }} width="80%" />
              <Skeleton width="40%" height={36} />
              <Skeleton variant="rounded" height={36} sx={{ mt: 2, borderRadius: 999 }} />
            </Box>
          ))}

        {visible.map((product) => (
          <ProductCard key={product.id} product={product} onAdded={(name, qty) => setAdded(`${qty}× ${name}`)} />
        ))}
      </Box>

      {products && visible.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography variant="h2">Nenhum produto encontrado</Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Tente buscar por outro nome.
          </Typography>
        </Box>
      )}

      <Snackbar
        open={added !== null}
        autoHideDuration={3500}
        onClose={() => setAdded(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setAdded(null)}
          action={
            <Button color="inherit" size="small" onClick={() => { setAdded(null); dispatch(openCart()); }}>
              Ver carrinho
            </Button>
          }
        >
          Adicionado ao carrinho: {added}
        </Alert>
      </Snackbar>
    </Box>
  );
}
