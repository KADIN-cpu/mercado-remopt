import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { getSessionUser } from '../services/sessionService';

/** Só deixa passar quem está logado com uma conta de administrador. */
export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  const user = await getSessionUser(req);
  if (!user) throw new AppError(401, 'Entre com a conta de administrador', 'NOT_AUTHENTICATED');
  if (user.role !== 'admin') throw new AppError(403, 'Acesso restrito ao administrador', 'FORBIDDEN');
  next();
}
