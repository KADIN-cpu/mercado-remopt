import { Router } from 'express';
import { env } from '../config/env';
import { AppError } from '../errors/AppError';
import { login, loginWithGoogle, register, toUserDTO } from '../services/authService';
import { lookupCep } from '../services/geo/cepProvider';
import { endSession, getSessionUser, startSession } from '../services/sessionService';
import { parseGoogleInput, parseLoginInput, parseRegisterInput } from '../validation/authValidation';
import { parseDeliveryInput } from '../validation/deliveryValidation';

export const authRoutes = Router();

// GET /api/auth/config → o que o frontend precisa para mostrar o botão do Google
authRoutes.get('/config', (_req, res) => {
  res.json({ googleClientId: env.googleClientId });
});

// POST /api/auth/register { firstName, lastName, gender, email, password, avatar? }
authRoutes.post('/register', async (req, res) => {
  const user = await register(parseRegisterInput(req.body));
  await startSession(res, user);
  res.status(201).json(toUserDTO(user));
});

// POST /api/auth/login { email, password }
authRoutes.post('/login', async (req, res) => {
  const user = await login(parseLoginInput(req.body));
  await startSession(res, user);
  res.json(toUserDTO(user));
});

// POST /api/auth/google { credential }  (ID token devolvido pelo botão do Google)
authRoutes.post('/google', async (req, res) => {
  const user = await loginWithGoogle(parseGoogleInput(req.body));
  await startSession(res, user);
  res.json(toUserDTO(user));
});

// GET /api/auth/me → usuário logado (401 se não houver sessão)
authRoutes.get('/me', async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) throw new AppError(401, 'Você não está logado', 'NOT_AUTHENTICATED');
  res.json(toUserDTO(user));
});

// PUT /api/auth/address { cep, number, complement? } → salva o endereço de entrega na conta
authRoutes.put('/address', async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) throw new AppError(401, 'Entre na sua conta para salvar um endereço', 'NOT_AUTHENTICATED');

  const input = parseDeliveryInput(req.body);
  const found = await lookupCep(input.cep);
  user.address = { ...found, number: input.number, complement: input.complement };
  await user.save();
  res.json(toUserDTO(user));
});

// POST /api/auth/logout
authRoutes.post('/logout', async (req, res) => {
  await endSession(req, res);
  res.status(204).end();
});
