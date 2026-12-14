import { hashPassword } from '../services/passwordService';
import { User } from '../models';
import { emailLookupHash } from '../services/cryptoService';

/**
 * Conta de TESTE para quem for avaliar o projeto entrar sem precisar se cadastrar.
 * Os mesmos dados estão no README. Não é uma conta real.
 */
export const TEST_USER = {
  firstName: 'Teste',
  lastName: 'Mercadinho',
  gender: 'nao_informar',
  email: 'teste@example.com',
  password: 'Mercadinho@2026',
} as const;

/**
 * Garante que a conta de teste exista. Roda em toda subida do backend:
 * se a conta tiver sido apagada, é criada de novo; se já existir, nada muda.
 */
export async function ensureTestUser(): Promise<'created' | 'exists'> {
  const [, created] = await User.findOrCreate({
    where: { emailHash: emailLookupHash(TEST_USER.email) },
    defaults: {
      firstName: TEST_USER.firstName,
      lastName: TEST_USER.lastName,
      gender: TEST_USER.gender,
      email: TEST_USER.email,
      passwordHash: await hashPassword(TEST_USER.password),
      googleId: null,
      avatarUrl: null,
    },
  });
  return created ? 'created' : 'exists';
}

/**
 * Conta de ADMINISTRADOR do painel (/admin): cadastra produtos, preços e regras de frete
 * e acompanha os pedidos. Os mesmos dados estão no README. Não é uma conta real.
 */
export const ADMIN_USER = {
  firstName: 'Admin',
  lastName: 'Mercadinho',
  email: 'admin@example.com',
  password: 'Admin@Mercadinho2026',
} as const;

/**
 * Garante a conta de admin em toda subida. Se alguém tiver se cadastrado pelo site com este
 * e-mail, a senha volta a ser a documentada: assim ninguém vira admin escolhendo a própria senha.
 */
export async function ensureAdminUser(): Promise<'created' | 'exists'> {
  const passwordHash = await hashPassword(ADMIN_USER.password);
  const [admin, created] = await User.findOrCreate({
    where: { emailHash: emailLookupHash(ADMIN_USER.email) },
    defaults: {
      firstName: ADMIN_USER.firstName,
      lastName: ADMIN_USER.lastName,
      gender: 'nao_informar',
      email: ADMIN_USER.email,
      passwordHash,
      googleId: null,
      avatarUrl: null,
      role: 'admin',
    },
  });
  if (!created) {
    admin.role = 'admin';
    admin.passwordHash = passwordHash;
    admin.googleId = null;
    await admin.save();
  }
  return created ? 'created' : 'exists';
}
