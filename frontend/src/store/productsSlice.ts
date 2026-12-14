import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { ApiError, api, type Product } from '@/lib/api';
import { syncWithProducts } from './cartSlice';

export interface ProductsState {
  items: Product[] | null;
  error: string | null;
}

const initialState: ProductsState = { items: null, error: null };

/**
 * Carrega os produtos e atualiza o carrinho com o estoque mais recente.
 * Fica no Redux porque tanto a lista quanto o carrinho (depois de uma compra) precisam recarregar.
 */
export const fetchProducts = createAsyncThunk('products/fetch', async (_, { dispatch, rejectWithValue }) => {
  try {
    const products = await api.listProducts();
    dispatch(syncWithProducts(products));
    return products;
  } catch (err) {
    return rejectWithValue(err instanceof ApiError ? err.message : 'Não foi possível carregar os produtos.');
  }
});

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.items = action.payload;
        state.error = null;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.error = (action.payload as string) ?? 'Não foi possível carregar os produtos.';
      });
  },
});

export const productsReducer = productsSlice.reducer;
