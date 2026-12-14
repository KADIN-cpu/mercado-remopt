import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env';
import { AppError, conflict } from '../errors/AppError';
import { User } from '../models';
import type { SavedAddress } from '../models/User';
import type { LoginInput, RegisterInput } from '../validation/authValidation';
import { hashPassword, verifyPassword } from './passwordService';

export interface UserDTO {
  id: number;
  firstName: string;
  lastName: string;
  gender: string | null;
  email: string;
  avatarUrl: string | null;
  hasGoogle: boolean;
  address: SavedAddress | null;
  role: 'cliente' | 'admin';
}

export function toUserDTO(user: User): UserDTO {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    gender: user.gender,
    email: user.email,
    avatarUrl: user.avatarUrl,
    hasGoogle: user.googleId !== null,
    address: user.address ?? null,
    role: user.role,
  };
}

const invalidCredentials = () => new AppError(401, 'E-mail ou senha incorretos', 'INVALID_CREDENTIALS');

export async function register(input: RegisterInput): Promise<User> {
  if (await User.findOne({ where: { email: input.email } })) {
    throw conflict('Já existe uma conta com este e-mail', 'EMAIL_IN_USE');
  }
  return User.create({
    firstName: input.firstName,
    lastName: input.lastName,
    gender: input.gender,
    email: input.email,
    passwordHash: await hashPassword(input.password),
    googleId: null,
    avatarUrl: input.avatarUrl,
  });
}

export async function login({ email, password }: LoginInput): Promise<User> {
  const user = await User.findOne({ where: { email } });
  // Mesma mensagem para e-mail inexistente e senha errada: não revela quais e-mails têm conta.
  if (!user?.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
    throw invalidCredentials();
  }
  return user;
}

/**
 * Login com Google: o frontend recebe do Google um ID token (JWT assinado) e o envia para cá.
 * O backend confere a assinatura e se o token foi emitido para o nosso Client ID.
 * Na primeira vez, a conta é criada com nome, e-mail e foto do Google, sem a pessoa digitar nada.
 */
export async function loginWithGoogle(credential: string): Promise<User> {
  const clientId = env.googleClientId;
  if (!clientId) {
    throw new AppError(503, 'Login com Google não está configurado neste servidor', 'GOOGLE_NOT_CONFIGURED');
  }

  let payload;
  try {
    const ticket = await new OAuth2Client(clientId).verifyIdToken({ idToken: credential, audience: clientId });
    payload = ticket.getPayload();
  } catch {
    throw new AppError(401, 'Não foi possível confirmar o login com o Google', 'INVALID_GOOGLE_TOKEN');
  }
  if (!payload?.sub || !payload.email || !payload.email_verified) {
    throw new AppError(401, 'A conta Google precisa ter um e-mail verificado', 'INVALID_GOOGLE_TOKEN');
  }

  const email = payload.email.toLowerCase();
  const existing =
    (await User.findOne({ where: { googleId: payload.sub } })) ?? (await User.findOne({ where: { email } }));

  if (existing) {
    // Conta criada antes com e-mail e senha: passa a aceitar também o Google.
    if (!existing.googleId) {
      existing.googleId = payload.sub;
      existing.avatarUrl ??= payload.picture ?? null;
      await existing.save();
    }
    return existing;
  }

  return User.create({
    firstName: payload.given_name ?? payload.name ?? email.split('@')[0],
    lastName: payload.family_name ?? '',
    gender: null,
    email,
    passwordHash: null,
    googleId: payload.sub,
    avatarUrl: payload.picture ?? null,
  });
}
