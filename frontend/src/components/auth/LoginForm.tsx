'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ApiError, api } from '@/lib/api';
import { loggedIn } from '@/store/authSlice';
import { useAppDispatch } from '@/store/store';
import { AuthCard, OrDivider } from './AuthCard';
import { GoogleButton } from './GoogleButton';

export function LoginForm() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const user = await api.login(email, password);
      dispatch(loggedIn(user));
      router.push('/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível entrar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard title="Entrar" subtitle="Acesse sua conta do Mercadinho.">
      <GoogleButton text="signin_with" />
      <OrDivider />

      <Box component="form" onSubmit={submit} noValidate sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField label="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextField label="Senha" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <Button type="submit" variant="contained" size="large" disabled={submitting || !email || !password}>
          {submitting ? 'Entrando…' : 'Entrar'}
        </Button>
      </Box>

      <Box sx={{ mt: 3, pt: 2.5, borderTop: 1, borderColor: 'divider', textAlign: 'center' }}>
        <Typography color="text.secondary" sx={{ mb: 1 }}>
          Ainda não tem conta?
        </Typography>
        <Button variant="outlined" fullWidth component={Link} href="/cadastro">
          Criar sua conta
        </Button>
      </Box>
    </AuthCard>
  );
}
