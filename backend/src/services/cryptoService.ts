import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from 'node:crypto';

/**
 * Criptografia dos dados pessoais guardados no banco (hoje: o e-mail).
 *
 * - O e-mail é guardado CRIPTOGRAFADO com AES-256-GCM (dá para descriptografar com a chave,
 *   para mostrar na tela da conta). Cada valor usa um IV aleatório, então o mesmo e-mail gera
 *   textos diferentes a cada vez.
 * - Para achar a conta no login sem descriptografar o banco inteiro, guardamos também um
 *   HMAC-SHA256 do e-mail ("hash de busca"): sempre igual para o mesmo e-mail, mas impossível
 *   de reverter sem a chave. A coluna desse hash é única: dois cadastros com o mesmo e-mail não passam.
 *
 * A chave vem de DATA_ENCRYPTION_KEY. Sem ela, usa uma chave fixa de DESENVOLVIMENTO.
 */
const DEV_KEY = 'mercadinho-chave-de-desenvolvimento-nao-use-em-producao';

let keys: { encryption: Buffer; lookup: Buffer } | null = null;

function getKeys() {
  if (!keys) {
    const master = Buffer.from(process.env.DATA_ENCRYPTION_KEY || DEV_KEY);
    // Duas chaves diferentes derivadas da mesma chave-mestra (HKDF), uma para cada uso.
    keys = {
      encryption: Buffer.from(hkdfSync('sha256', master, 'mercadinho', 'email-encryption', 32)),
      lookup: Buffer.from(hkdfSync('sha256', master, 'mercadinho', 'email-lookup', 32)),
    };
  }
  return keys;
}

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Texto → "v1:iv:tag:conteúdo" (base64). O "tag" do GCM detecta qualquer alteração no valor salvo. */
export function encryptText(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getKeys().encryption, iv);
  const content = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64'), cipher.getAuthTag().toString('base64'), content.toString('base64')].join(':');
}

export function decryptText(stored: string): string {
  const [version, iv, tag, content] = stored.split(':');
  if (version !== 'v1' || !iv || !tag || !content) throw new Error('Formato de dado criptografado inválido');
  const decipher = createDecipheriv('aes-256-gcm', getKeys().encryption, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(content, 'base64')), decipher.final()]).toString('utf8');
}

/** Hash de busca do e-mail (HMAC-SHA256, 64 caracteres hex). */
export function emailLookupHash(email: string): string {
  return createHmac('sha256', getKeys().lookup).update(normalizeEmail(email)).digest('hex');
}
