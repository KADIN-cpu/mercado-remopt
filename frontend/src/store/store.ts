import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { authReducer } from './authSlice';
import { cartReducer } from './cartSlice';
import { deliveryReducer } from './deliverySlice';
import { productsReducer } from './productsSlice';
import { uiReducer } from './uiSlice';

export const makeStore = () =>
  configureStore({
    reducer: { cart: cartReducer, auth: authReducer, ui: uiReducer, products: productsReducer, delivery: deliveryReducer },
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
