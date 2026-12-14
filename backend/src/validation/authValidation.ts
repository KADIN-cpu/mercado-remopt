import { badRequest } from '../errors/AppError';
import { GENDERS, type Gender } from '../models/User';

export interface RegisterInput {
  firstName: string;
  lastName: string;
  gender: Gender;
  email: string;
  password: string;
  avatarUrl: string | null;
}

export interface LoginInput {
  email: string;
  password: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Foto enviada como data URL de imagem. O frontend já reduz para 256x256 antes de enviar.
const AVATAR_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;
const MAX_AVATAR_LENGTH = 400_000; // ~300 KB de imagem

const asObject = (body: unknown): Record<string, unknown> =>
  typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export function parseRegisterInput(body: unknown): RegisterInput {
  const data = asObject(body);
  const errors: string[] = [];

  const firstName = text(data.firstName);
  const lastName = text(data.lastName);
  const email = text(data.email).toLowerCase();
  const password = typeof data.password === 'string' ? data.password : '';
  const gender = data.gender;
  const avatar = data.avatar;

  if (firstName.length < 1 || firstName.length > 60) errors.push('Nome é obrigatório (até 60 caracteres)');
  if (lastName.length < 1 || lastName.length > 60) errors.push('Sobrenome é obrigatório (até 60 caracteres)');
  if (!GENDERS.includes(gender as Gender)) errors.push(`Gênero deve ser um destes: ${GENDERS.join(', ')}`);
  if (!EMAIL_PATTERN.test(email) || email.length > 254) errors.push('E-mail inválido');
  if (password.length < 8 || password.length > 200) errors.push('A senha deve ter pelo menos 8 caracteres');

  let avatarUrl: string | null = null;
  if (avatar !== undefined && avatar !== null && avatar !== '') {
    if (typeof avatar !== 'string' || !AVATAR_PATTERN.test(avatar)) {
      errors.push('Foto de perfil deve ser uma imagem PNG, JPEG ou WebP');
    } else if (avatar.length > MAX_AVATAR_LENGTH) {
      errors.push('Foto de perfil muito grande');
    } else {
      avatarUrl = avatar;
    }
  }

  if (errors.length > 0) throw badRequest('Dados do cadastro inválidos', errors);
  return { firstName, lastName, gender: gender as Gender, email, password, avatarUrl };
}

export function parseLoginInput(body: unknown): LoginInput {
  const data = asObject(body);
  const email = text(data.email).toLowerCase();
  const password = typeof data.password === 'string' ? data.password : '';
  if (!email || !password) throw badRequest('Informe e-mail e senha');
  return { email, password };
}

export function parseGoogleInput(body: unknown): string {
  const credential = asObject(body).credential;
  if (typeof credential !== 'string' || credential.length === 0) {
    throw badRequest('Credencial do Google ausente');
  }
  return credential;
}
