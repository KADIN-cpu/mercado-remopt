import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ error: 'Rota não encontrada', code: 'ROUTE_NOT_FOUND' });
}

// Express 5 encaminha para cá também os erros lançados em handlers async.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: err.message, code: err.code, details: err.details });
    return;
  }

  // JSON malformado no corpo da requisição (lançado pelo express.json()).
  if (isBodyParseError(err)) {
    res.status(400).json({ error: 'Corpo da requisição não é um JSON válido', code: 'INVALID_JSON' });
    return;
  }

  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor', code: 'INTERNAL_ERROR' });
}

function isBodyParseError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'type' in err && err.type === 'entity.parse.failed';
}
