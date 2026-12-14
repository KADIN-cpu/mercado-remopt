import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface UiState {
  /** Texto da busca do cabeçalho. */
  search: string;
  cartOpen: boolean;
}

const initialState: UiState = { search: '', cartOpen: false };

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setSearch(state, action: PayloadAction<string>) {
      state.search = action.payload;
    },
    openCart(state) {
      state.cartOpen = true;
    },
    closeCart(state) {
      state.cartOpen = false;
    },
  },
});

export const { setSearch, openCart, closeCart } = uiSlice.actions;
export const uiReducer = uiSlice.reducer;
