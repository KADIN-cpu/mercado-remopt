'use client';

import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ApiError, api, type Gender } from '@/lib/api';
import { resizeToAvatar } from '@/lib/image';
import { tokens } from '@/lib/theme';
import { loggedIn } from '@/store/authSlice';
import { useAppDispatch } from '@/store/store';
import { AuthCard, OrDivider } from './AuthCard';
import { GoogleButton } from './GoogleButton';

const GENDER_OPTIONS: Array<{ value: Gender; label: string }> = [
  { value: 'feminino', label: 'Feminino' },
  { value: 'masculino', label: 'Masculino' },
  { value: 'outro', label: 'Outro' },
  { value: 'nao_informar', label: 'Prefiro não informar' },
];

export function RegisterForm() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const fileInput = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({ firstName: '', lastName: '', gender: '' as Gender | '', email: '', password: '' });
  const [avatar, setAvatar] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const update = (field: keyof typeof form) => (event: ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const pickAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // permite escolher o mesmo arquivo de novo
    if (!file) return;
    setAvatarError(null);
    try {
      setAvatar(await resizeToAvatar(file));
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Não foi possível usar esta imagem.');
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.gender) {
      setErrors(['Escolha uma opção de gênero.']);
      return;
    }
    setSubmitting(true);
    setErrors([]);
    try {
      const user = await api.register({ ...form, gender: form.gender, avatar });
      dispatch(loggedIn(user));
      router.push('/');
    } catch (err) {
      if (err instanceof ApiError && Array.isArray(err.details)) setErrors(err.details as string[]);
      else setErrors([err instanceof ApiError ? err.message : 'Não foi possível criar a conta.']);
    } finally {
      setSubmitting(false);
    }
  };

  const filled = form.firstName.trim() && form.lastName.trim() && form.gender && form.email.trim() && form.password;

  return (
    <AuthCard title="Criar conta" subtitle="Leva menos de um minuto." width={520}>
      <GoogleButton text="signup_with" />
      <OrDivider />

      <Box component="form" onSubmit={submit} noValidate sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {errors.length > 0 && (
          <Alert severity="error">
            {errors.length === 1 ? errors[0] : (
              <Box component="ul" sx={{ m: 0, pl: 2 }}>
                {errors.map((message) => <li key={message}>{message}</li>)}
              </Box>
            )}
          </Alert>
        )}

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar src={avatar ?? undefined} alt="Prévia da foto de perfil" sx={{ width: 72, height: 72, bgcolor: tokens.imageBg, color: tokens.muted, border: `1px dashed ${tokens.line}` }}>
            <PhotoCameraOutlinedIcon />
          </Avatar>
          <Box>
            <Typography sx={{ fontWeight: 600 }}>Foto de perfil <Box component="span" sx={{ color: 'text.secondary', fontWeight: 400 }}>(opcional)</Box></Typography>
            <Box sx={{ display: 'flex', gap: 1, mt: 0.75 }}>
              <Button size="small" variant="outlined" onClick={() => fileInput.current?.click()}>
                {avatar ? 'Trocar foto' : 'Adicionar foto'}
              </Button>
              {avatar && (
                <Button size="small" color="inherit" onClick={() => setAvatar(null)}>
                  Remover
                </Button>
              )}
            </Box>
            <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pickAvatar} />
          </Box>
        </Box>
        {avatarError && <Alert severity="warning">{avatarError}</Alert>}

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
          <TextField label="Nome" autoComplete="given-name" required value={form.firstName} onChange={update('firstName')} slotProps={{ htmlInput: { maxLength: 60 } }} />
          <TextField label="Sobrenome" autoComplete="family-name" required value={form.lastName} onChange={update('lastName')} slotProps={{ htmlInput: { maxLength: 60 } }} />
        </Box>

        <TextField select label="Gênero" required value={form.gender} onChange={update('gender')}>
          {GENDER_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>

        <TextField label="E-mail" type="email" autoComplete="email" required value={form.email} onChange={update('email')} />
        <TextField
          label="Senha"
          type="password"
          autoComplete="new-password"
          required
          value={form.password}
          onChange={update('password')}
          helperText="Pelo menos 8 caracteres."
          error={form.password.length > 0 && form.password.length < 8}
        />

        <Button type="submit" variant="contained" size="large" disabled={submitting || !filled}>
          {submitting ? 'Criando conta…' : 'Criar conta'}
        </Button>
      </Box>

      <Typography color="text.secondary" sx={{ mt: 2.5, textAlign: 'center' }}>
        Já tem conta?{' '}
        <Link href="/entrar" style={{ color: tokens.accent, fontWeight: 600 }}>
          Entrar
        </Link>
      </Typography>
    </AuthCard>
  );
}
