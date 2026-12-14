/**
 * Erro "esperado" da aplicação: vira uma resposta HTTP com status e mensagem claros.
 * Qualquer outro erro é tratado como falha interna (500).
 */
export class AppError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const badRequest = (message: string, details?: unknown) =>
  new AppError(400, message, 'VALIDATION_ERROR', details);

export const notFound = (message: string, details?: unknown) =>
  new AppError(404, message, 'NOT_FOUND', details);

export const conflict = (message: string, code: string, details?: unknown) =>
  new AppError(409, message, code, details);
