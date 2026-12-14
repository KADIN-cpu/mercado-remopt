import type { Metadata } from 'next';
import { RegisterForm } from '@/components/auth/RegisterForm';

export const metadata: Metadata = { title: 'Criar conta · Mercadinho' };

export default function RegisterPage() {
  return <RegisterForm />;
}
