'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import { loadSession } from './authSlice';
import { hydrate, type CartItem } from './cartSlice';
import { makeStore } from './store';

const STORAGE_KEY = 'mercadinho:cart';

/**
 * Cria o store do Redux, descobre quem está logado e mantém o carrinho
 * salvo no navegador entre recarregamentos.
 */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(makeStore);

  useEffect(() => {
    store.dispatch(loadSession());

    const saved = readSavedCart();
    if (saved.length > 0) store.dispatch(hydrate(saved));

    return store.subscribe(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(store.getState().cart.items));
      } catch {
        // Navegador sem localStorage (ex.: modo privado): o carrinho só não é lembrado.
      }
    });
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}

function readSavedCart(): CartItem[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        typeof item?.productId === 'number' &&
        typeof item?.name === 'string' &&
        typeof item?.priceCents === 'number' &&
        typeof item?.stock === 'number' &&
        typeof item?.quantity === 'number',
    );
  } catch {
    return [];
  }
}
