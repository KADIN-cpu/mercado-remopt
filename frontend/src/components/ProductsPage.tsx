'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, api, type Product } from '@/lib/api';
import { tokens } from '@/lib/theme';
import { syncWithProducts } from '@/store/cartSlice';
import { useAppDispatch } from '@/store/store';
import { CartPanel } from './CartPanel';
import { ProductRow } from './ProductRow';

// Busca sem diferenciar acentos e maiúsculas: "acucar" encontra "Açúcar".
const normalize = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export function ProductsPage() {
  const dispatch = useAppDispatch();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const loadProducts = useCallback(
    () =>
      api
        .listProducts()
        .then((list) => {
          setProducts(list);
          setError(null);
          // Mantém o carrinho coerente com o estoque mais recente.
          dispatch(syncWithProducts(list));
        })
        .catch((err) => {
          setError(err instanceof ApiError ? err.message : 'Não foi possível carregar os produtos.');
        }),
    [dispatch],
  );

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const visible = useMemo(() => {
    const term = normalize(search.trim());
    return (products ?? []).filter((product) => normalize(product.name).includes(term));
  }, [products, search]);

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 2, md: 4 }, pt: { xs: 5, md: 9 }, pb: 10 }}>
      <Box
        component="section"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '7fr 5fr' },
          gap: { xs: 3, md: 6 },
          alignItems: 'end',
          mb: { xs: 5, md: 8 },
        }}
      >
        <Box>
          <Typography variant="overline" color="text.secondary" component="p">
            Mercearia · {products ? `${products.length} produtos` : 'carregando'}
          </Typography>
          <Typography variant="h1" sx={{ mt: 1 }}>
            Produtos da <em>casa</em>
          </Typography>
        </Box>
        <Box>
          <Typography color="text.secondary" sx={{ maxWidth: 440, mb: 2.5 }}>
            Escolha a quantidade, adicione ao carrinho e finalize a compra. Itens esgotados ficam visíveis, mas não
            podem ser adicionados.
          </Typography>
          <TextField
            label="Buscar produto"
            placeholder="Ex.: arroz, café"
            size="small"
            fullWidth
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ maxWidth: 440, '& .MuiOutlinedInput-root': { bgcolor: 'background.paper' } }}
          />
        </Box>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 8fr) minmax(320px, 4fr)' },
          gap: { xs: 5, md: 6 },
          alignItems: 'start',
        }}
      >
        <Box component="section" aria-label="Lista de produtos">
          {error && (
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={loadProducts}>
                  Tentar de novo
                </Button>
              }
              sx={{ mb: 2 }}
            >
              {error}
            </Alert>
          )}

          {!products && !error && <ProductListSkeleton />}

          {products && (
            <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0, borderBottom: `1px solid ${tokens.line}` }}>
              {visible.map((product, index) => (
                <ProductRow key={product.id} product={product} index={index} />
              ))}
              {visible.length === 0 && (
                <Box component="li" sx={{ py: 4, borderTop: `1px solid ${tokens.line}` }}>
                  <Typography color="text.secondary">Nenhum produto encontrado para “{search}”.</Typography>
                </Box>
              )}
            </Box>
          )}
        </Box>

        <CartPanel onPurchaseFinished={loadProducts} />
      </Box>
    </Box>
  );
}

function ProductListSkeleton() {
  return (
    <Box aria-busy="true" aria-label="Carregando produtos">
      {Array.from({ length: 6 }, (_, i) => (
        <Box key={i} sx={{ display: 'flex', gap: 2.5, py: 2.5, borderTop: `1px solid ${tokens.line}` }}>
          <Skeleton variant="rectangular" width={64} height={64} />
          <Box sx={{ flex: 1 }}>
            <Skeleton width="45%" height={28} />
            <Skeleton width="25%" />
          </Box>
        </Box>
      ))}
    </Box>
  );
}
