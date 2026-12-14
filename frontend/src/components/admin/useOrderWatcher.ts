'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type Dashboard, type Order } from '@/lib/api';
import { playAttention, playNewOrder } from '@/lib/sound';

const POLL_MS = 5000;
export const ACK_DEADLINE_MS = 5 * 60 * 1000;

export interface NewOrderAlert {
  order: Order;
  /** Muda a cada alerta, para a notificação reaparecer mesmo com o mesmo texto. */
  key: number;
}

/** Quanto tempo falta (positivo) ou passou (negativo) do prazo de 5 min para confirmar. */
export const msUntilDeadline = (order: Order, now: number) =>
  new Date(order.createdAt).getTime() + ACK_DEADLINE_MS - now;

export const isOverdue = (order: Order, now: number) => !order.acknowledgedAt && msUntilDeadline(order, now) <= 0;

/**
 * Acompanha os pedidos do painel:
 * - consulta a API a cada 5 s (polling);
 * - pedido que não existia na consulta anterior → toca o sino e mostra a notificação;
 * - relógio de 1 s para os cronômetros; pedido que passa de 5 min sem confirmação → alerta de atenção.
 */
export function useOrderWatcher() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [newOrderAlert, setNewOrderAlert] = useState<NewOrderAlert | null>(null);
  const [attentionAlert, setAttentionAlert] = useState<Order | null>(null);

  const knownIds = useRef<Set<number> | null>(null);
  const warnedOverdue = useRef<Set<number>>(new Set());

  const refresh = useCallback(async () => {
    try {
      const [list, stats] = await Promise.all([api.admin.orders(), api.admin.dashboard()]);
      setOrders(list);
      setDashboard(stats);
      setError(null);

      // Primeira carga só registra o que já existe; daí em diante, id desconhecido = pedido novo.
      const fresh = knownIds.current ? list.filter((order) => !knownIds.current!.has(order.id)) : [];
      knownIds.current = new Set(list.map((order) => order.id));
      if (fresh.length > 0) {
        playNewOrder();
        setNewOrderAlert({ order: fresh[0], key: Date.now() });
      }
    } catch {
      setError('Não foi possível atualizar os pedidos. Tentando de novo…');
    }
  }, []);

  // Polling: busca já ao abrir e depois a cada 5 s.
  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, POLL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refresh]);

  // Relógio dos cronômetros.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Pedido que acabou de passar dos 5 min sem confirmação: avisa uma vez.
  useEffect(() => {
    if (!orders) return;
    const late = orders.filter((order) => isOverdue(order, now) && !warnedOverdue.current.has(order.id));
    if (late.length === 0) return;
    late.forEach((order) => warnedOverdue.current.add(order.id));
    // Só toca se o som já foi ativado (o navegador exige um clique antes).
    playAttention();
    const timer = setTimeout(() => setAttentionAlert(late[0]), 0);
    return () => clearTimeout(timer);
  }, [orders, now]);

  const acknowledge = useCallback(
    async (id: number) => {
      const updated = await api.admin.acknowledge(id);
      setOrders((list) => list?.map((order) => (order.id === id ? updated : order)) ?? null);
      // Pedido resolvido: os avisos sobre ele somem da tela.
      setAttentionAlert((alert) => (alert?.id === id ? null : alert));
      setNewOrderAlert((alert) => (alert?.order.id === id ? null : alert));
      refresh();
    },
    [refresh],
  );

  return {
    orders,
    dashboard,
    error,
    now,
    newOrderAlert,
    dismissNewOrder: () => setNewOrderAlert(null),
    attentionAlert,
    dismissAttention: () => setAttentionAlert(null),
    acknowledge,
    refresh,
  };
}
