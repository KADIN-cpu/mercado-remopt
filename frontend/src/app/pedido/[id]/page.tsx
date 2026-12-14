import type { Metadata } from 'next';
import { OrderTracking } from '@/components/OrderTracking';

export const metadata: Metadata = { title: 'Seu pedido · Mercadinho' };

export default function OrderPage() {
  return <OrderTracking />;
}
