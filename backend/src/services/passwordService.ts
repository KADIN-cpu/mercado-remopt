import { randomBytes, scrypt, timingSafeEqual, type BinaryLike } from 'node:crypto';

// scrypt é um algoritmo de hash de senha lento de propósito (dificulta força bruta)
// e já vem no Node, sem dependência extra.
const KEY_LENGTH = 64;

function derive(password: string, salt: BinaryLike): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, KEY_LENGTH, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

/** Gera "scrypt:<salt>:<hash>". Cada senha tem um salt aleatório próprio. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `scrypt:${salt.toString('hex')}:${key.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, saltHex, keyHex] = stored.split(':');
  if (algorithm !== 'scrypt' || !saltHex || !keyHex) return false;

  const expected = Buffer.from(keyHex, 'hex');
  const actual = await derive(password, Buffer.from(saltHex, 'hex'));
  // Comparação em tempo constante, para não vazar informação pelo tempo de resposta.
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
