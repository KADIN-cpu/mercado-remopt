import { createHash, randomBytes } from 'node:crypto';
import type { CookieOptions, Request, Response } from 'express';
import { Op } from 'sequelize';
import { env } from '../config/env';
import { Session, User } from '../models';

export const SESSION_COOKIE = 'sid';
const SESSION_DAYS = 7;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

const cookieOptions = (): CookieOptions => ({
  httpOnly: true, // o JavaScript da página não consegue ler o cookie
  sameSite: 'lax',
  secure: env.cookieSecure,
  path: '/',
});

/**
 * Cria uma sessão e envia o cookie. O cookie leva um token aleatório;
 * no banco fica só o hash dele, então um vazamento do banco não entrega sessões válidas.
 */
export async function startSession(res: Response, user: User) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await Session.create({ id: hashToken(token), userId: user.id, expiresAt });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), expires: expiresAt });
}

/** Devolve o usuário da sessão do cookie, ou null se não houver sessão válida. */
export async function getSessionUser(req: Request): Promise<User | null> {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token) return null;

  const session = await Session.findOne({
    where: { id: hashToken(token), expiresAt: { [Op.gt]: new Date() } },
    include: [{ model: User, as: 'user' }],
  });
  return session?.user ?? null;
}

export async function endSession(req: Request, res: Response) {
  const token = readCookie(req, SESSION_COOKIE);
  if (token) await Session.destroy({ where: { id: hashToken(token) } });
  res.clearCookie(SESSION_COOKIE, cookieOptions());
}

function readCookie(req: Request, name: string): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) {
      try {
        return decodeURIComponent(rest.join('='));
      } catch {
        return null; // cookie malformado: tratado como "sem sessão"
      }
    }
  }
  return null;
}
