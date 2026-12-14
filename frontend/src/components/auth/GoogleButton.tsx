'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ApiError, api } from '@/lib/api';
import { loggedIn } from '@/store/authSlice';
import { useAppDispatch, useAppSelector } from '@/store/store';

// Tipos mínimos do Google Identity Services (script carregado de accounts.google.com).
interface GoogleIdentity {
  accounts: {
    id: {
      initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void;
      renderButton(element: HTMLElement, options: Record<string, unknown>): void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('script do Google não carregou'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/**
 * Botão "Continuar com o Google". Um clique: o Google devolve um ID token,
 * que enviamos ao backend; ele confere o token e cria a conta (ou entra) na hora.
 */
export function GoogleButton({ text = 'continue_with' }: { text?: 'continue_with' | 'signup_with' | 'signin_with' }) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { googleClientId, status } = useAppSelector((state) => state.auth);
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!googleClientId) return;
    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        const container = containerRef.current;
        if (cancelled || !window.google || !container) return;

        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: async ({ credential }) => {
            try {
              const user = await api.loginWithGoogle(credential);
              dispatch(loggedIn(user));
              router.push('/');
            } catch (err) {
              setError(err instanceof ApiError ? err.message : 'Não foi possível entrar com o Google.');
            }
          },
        });
        window.google.accounts.id.renderButton(container, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text,
          locale: 'pt-BR',
          width: Math.min(container.offsetWidth || 360, 400),
        });
      })
      .catch(() => setError('Não foi possível carregar o login do Google. Confira sua conexão.'));

    return () => {
      cancelled = true;
    };
  }, [googleClientId, text, dispatch, router]);

  if (status === 'loading') {
    return <Skeleton variant="rounded" height={44} sx={{ borderRadius: 999 }} />;
  }

  if (!googleClientId) {
    return (
      <Box>
        <Button fullWidth variant="outlined" color="inherit" disabled startIcon={<GoogleLogo />} sx={{ py: 1.1 }}>
          Continuar com o Google
        </Button>
        <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', mt: 0.75, textAlign: 'center' }}>
          Indisponível: o servidor ainda não tem o GOOGLE_CLIENT_ID configurado.
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Box ref={containerRef} sx={{ minHeight: 44, display: 'flex', justifyContent: 'center' }} />
      {error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error}
        </Alert>
      )}
    </Box>
  );
}

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z" />
      <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}
