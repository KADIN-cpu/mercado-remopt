'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import type { Product } from '@/lib/api';
import { tokens } from '@/lib/theme';
import { addItem } from '@/store/cartSlice';
import { useAppDispatch, useAppSelector } from '@/store/store';
import { Price } from './Price';
import { ProductArt } from './ProductArt';

const MAX_OPTIONS = 10;

export function ProductCard({ product, onAdded }: { product: Product; onAdded: (name: string, quantity: number) => void }) {
  const dispatch = useAppDispatch();
  const inCart = useAppSelector(
    (state) => state.cart.items.find((item) => item.productId === product.id)?.quantity ?? 0,
  );
  const [quantity, setQuantity] = useState(1);

  const soldOut = product.stock <= 0;
  // Quanto ainda dá para adicionar sem passar do estoque.
  const available = Math.max(product.stock - inCart, 0);
  const options = Array.from({ length: Math.min(available, MAX_OPTIONS) }, (_, i) => i + 1);
  const chosen = Math.min(quantity, Math.max(available, 1));

  const add = () => {
    dispatch(addItem({ product, quantity: chosen }));
    onAdded(product.name, chosen);
    setQuantity(1);
  };

  return (
    <Box
      component="article"
      sx={{
        bgcolor: 'background.paper',
        border: `1px solid ${tokens.line}`,
        borderRadius: 2,
        p: { xs: 1.25, sm: 2 },
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        transition: 'box-shadow 200ms ease',
        '&:hover': { boxShadow: '0 6px 24px rgba(16, 32, 24, 0.08)' },
      }}
    >
      <Box sx={{ bgcolor: tokens.imageBg, borderRadius: 1.5, display: 'grid', placeItems: 'center', py: 1.5, position: 'relative' }}>
        <ProductArt name={product.name} soldOut={soldOut} />
        {soldOut && (
          <Box
            component="span"
            sx={{ position: 'absolute', top: 10, left: 10, bgcolor: tokens.danger, color: '#FFFFFF', fontSize: '0.72rem', fontWeight: 700, px: 1, py: 0.25, borderRadius: 1 }}
          >
            Esgotado
          </Box>
        )}
      </Box>

      <Typography
        variant="h3"
        component="h3"
        sx={{ minHeight: '2.7em', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
      >
        {product.name}
      </Typography>

      <Price cents={product.priceCents} />

      <StockLine stock={product.stock} inCart={inCart} />

      <Box sx={{ mt: 'auto', display: 'flex', flexDirection: 'column', gap: 1, pt: 0.5 }}>
        {!soldOut && available > 0 && (
          <TextField
            select
            label="Qtd."
            value={chosen}
            onChange={(event) => setQuantity(Number(event.target.value))}
            sx={{ width: 96 }}
          >
            {options.map((n) => (
              <MenuItem key={n} value={n}>
                {n}
              </MenuItem>
            ))}
          </TextField>
        )}
        <Button variant="contained" onClick={add} disabled={soldOut || available === 0} fullWidth>
          {soldOut ? (
            'Indisponível'
          ) : available === 0 ? (
            'Limite no carrinho'
          ) : (
            <>
              Adicionar
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                &nbsp;ao carrinho
              </Box>
            </>
          )}
        </Button>
      </Box>
    </Box>
  );
}

function StockLine({ stock, inCart }: { stock: number; inCart: number }) {
  let text = `Em estoque (${stock})`;
  let color: string = tokens.accent;
  if (stock <= 0) {
    text = 'Esgotado no momento';
    color = tokens.danger;
  } else if (stock <= 5) {
    text = stock === 1 ? 'Só resta 1 unidade' : `Só restam ${stock} unidades`;
    color = tokens.warning;
  }

  return (
    <Typography sx={{ fontSize: '0.85rem', color, fontWeight: 600 }}>
      {text}
      {inCart > 0 && (
        <Box component="span" sx={{ color: 'text.secondary', fontWeight: 400 }}>
          {' '}
          · {inCart} no carrinho
        </Box>
      )}
    </Typography>
  );
}
