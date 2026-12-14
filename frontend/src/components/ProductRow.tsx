'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import type { Product } from '@/lib/api';
import { formatCents } from '@/lib/format';
import { fonts, tokens } from '@/lib/theme';
import { addItem } from '@/store/cartSlice';
import { useAppDispatch, useAppSelector } from '@/store/store';
import { ProductMark } from './ProductMark';
import { QuantityStepper } from './QuantityStepper';

export function ProductRow({ product, index }: { product: Product; index: number }) {
  const dispatch = useAppDispatch();
  const inCart = useAppSelector(
    (state) => state.cart.items.find((item) => item.productId === product.id)?.quantity ?? 0,
  );
  const [quantity, setQuantity] = useState(1);

  const soldOut = product.stock <= 0;
  // Quanto ainda dá para adicionar sem passar do estoque.
  const available = Math.max(product.stock - inCart, 0);
  const chosen = Math.min(quantity, Math.max(available, 1));

  const add = () => {
    dispatch(addItem({ product, quantity: chosen }));
    setQuantity(1);
  };

  return (
    <Box
      component="li"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '28px 64px 1fr', sm: '36px 64px 1fr auto' },
        columnGap: { xs: 1.5, sm: 2.5 },
        rowGap: 1.5,
        alignItems: 'center',
        py: 2.5,
        borderTop: `1px solid ${tokens.line}`,
      }}
    >
      <Typography component="span" sx={{ fontFamily: fonts.mono, fontSize: '0.78rem', color: 'text.secondary' }}>
        {String(index + 1).padStart(2, '0')}
      </Typography>

      <ProductMark id={product.id} name={product.name} soldOut={soldOut} />

      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h3" component="h3" sx={{ color: soldOut ? 'text.secondary' : 'text.primary' }}>
          {product.name}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, mt: 0.5, alignItems: 'baseline', flexWrap: 'wrap' }}>
          <Typography component="span" sx={{ fontFamily: fonts.mono, fontSize: '0.95rem' }}>
            {formatCents(product.priceCents)}
          </Typography>
          {soldOut ? (
            <Typography
              component="span"
              sx={{
                fontFamily: fonts.mono,
                fontSize: '0.7rem',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: tokens.danger,
                border: `1px solid ${tokens.danger}`,
                px: 0.75,
                py: 0.1,
              }}
            >
              Esgotado
            </Typography>
          ) : (
            <Typography component="span" sx={{ fontFamily: fonts.mono, fontSize: '0.78rem', color: 'text.secondary' }}>
              {product.stock} em estoque{inCart > 0 && ` · ${inCart} no carrinho`}
            </Typography>
          )}
        </Box>
      </Box>

      <Box
        sx={{
          gridColumn: { xs: '2 / -1', sm: 'auto' },
          display: 'flex',
          gap: 1.5,
          alignItems: 'center',
          justifyContent: { xs: 'flex-start', sm: 'flex-end' },
        }}
      >
        <QuantityStepper
          label={`Quantidade de ${product.name}`}
          value={chosen}
          max={Math.max(available, 1)}
          onChange={setQuantity}
          disabled={soldOut || available === 0}
        />
        <Button
          variant="outlined"
          color="inherit"
          onClick={add}
          disabled={soldOut || available === 0}
          sx={{ borderColor: tokens.line, minWidth: 118, height: 36 }}
        >
          {soldOut ? 'Indisponível' : available === 0 ? 'Limite atingido' : 'Adicionar'}
        </Button>
      </Box>
    </Box>
  );
}
