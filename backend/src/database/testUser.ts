import { hashPassword } from '../services/passwordService';
import { User } from '../models';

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
    where: { email: TEST_USER.email },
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
