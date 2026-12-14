import type { Metadata } from 'next';
import { OrderHistory } from '@/components/OrderHistory';

export const metadata: Metadata = { title: 'Histórico · Mercadinho' };

export default function HistoryPage() {
  return <OrderHistory />;
}
