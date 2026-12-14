import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CepAddress, DeliveryInput, DeliveryType, ShippingQuote } from '@/lib/api';

export interface DeliveryState {
  mode: DeliveryType;
  form: DeliveryInput;
  /** Rua/bairro/cidade do CEP digitado (preenchido sozinho). */
  cepAddress: CepAddress | null;
  /** Último frete calculado para o endereço do formulário. */
  quote: ShippingQuote | null;
}

const initialState: DeliveryState = {
  mode: 'entrega',
  form: { cep: '', number: '', complement: '' },
  cepAddress: null,
  quote: null,
};

const deliverySlice = createSlice({
  name: 'delivery',
  initialState,
  reducers: {
    setMode(state, action: PayloadAction<DeliveryType>) {
      state.mode = action.payload;
    },
    /** Qualquer mudança no endereço invalida o frete calculado antes. */
    updateForm(state, action: PayloadAction<Partial<DeliveryInput>>) {
      if (action.payload.cep !== undefined && action.payload.cep !== state.form.cep) state.cepAddress = null;
      state.form = { ...state.form, ...action.payload };
      state.quote = null;
    },
    setCepAddress(state, action: PayloadAction<CepAddress | null>) {
      state.cepAddress = action.payload;
    },
    setQuote(state, action: PayloadAction<ShippingQuote | null>) {
      state.quote = action.payload;
    },
  },
});

export const { setMode, updateForm, setCepAddress, setQuote } = deliverySlice.actions;
export const deliveryReducer = deliverySlice.reducer;
