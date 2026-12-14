import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Product } from '@/lib/api';

export interface CartItem {
  productId: number;
  name: string;
  /** Preço exibido no carrinho. O valor cobrado é recalculado pelo backend. */
  priceCents: number;
  /** Estoque conhecido na última vez que a lista de produtos foi carregada. */
  stock: number;
  quantity: number;
}

export interface CartState {
  items: CartItem[];
}

const initialState: CartState = { items: [] };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addItem(state, action: PayloadAction<{ product: Product; quantity: number }>) {
      const { product, quantity } = action.payload;
      if (product.stock <= 0 || quantity <= 0) return;

      const existing = state.items.find((item) => item.productId === product.id);
      if (existing) {
        existing.name = product.name;
        existing.priceCents = product.priceCents;
        existing.stock = product.stock;
        existing.quantity = Math.min(existing.quantity + quantity, product.stock);
      } else {
        state.items.push({
          productId: product.id,
          name: product.name,
          priceCents: product.priceCents,
          stock: product.stock,
          quantity: Math.min(quantity, product.stock),
        });
      }
    },

    /** Nunca deixa a quantidade passar do estoque nem ficar abaixo de 1. */
    setQuantity(state, action: PayloadAction<{ productId: number; quantity: number }>) {
      const item = state.items.find((i) => i.productId === action.payload.productId);
      if (item) item.quantity = clamp(action.payload.quantity, 1, item.stock);
    },

    removeItem(state, action: PayloadAction<number>) {
      state.items = state.items.filter((item) => item.productId !== action.payload);
    },

    clearCart(state) {
      state.items = [];
    },

    /**
     * Atualiza o carrinho com a lista de produtos mais recente: preço, nome e estoque.
     * Produtos que esgotaram ou sumiram saem do carrinho; quantidades acima do estoque são reduzidas.
     */
    syncWithProducts(state, action: PayloadAction<Product[]>) {
      const byId = new Map(action.payload.map((product) => [product.id, product]));
      state.items = state.items.flatMap((item) => {
        const product = byId.get(item.productId);
        if (!product || product.stock <= 0) return [];
        return [
          {
            ...item,
            name: product.name,
            priceCents: product.priceCents,
            stock: product.stock,
            quantity: Math.min(item.quantity, product.stock),
          },
        ];
      });
    },

    /** Restaura o carrinho salvo no navegador. */
    hydrate(state, action: PayloadAction<CartItem[]>) {
      state.items = action.payload;
    },
  },
});

export const { addItem, setQuantity, removeItem, clearCart, syncWithProducts, hydrate } = cartSlice.actions;
export const cartReducer = cartSlice.reducer;

type WithCart = { cart: CartState };
export const selectCartItems = (state: WithCart) => state.cart.items;
export const selectCartCount = (state: WithCart) => state.cart.items.reduce((sum, item) => sum + item.quantity, 0);
export const selectCartTotalCents = (state: WithCart) =>
  state.cart.items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
