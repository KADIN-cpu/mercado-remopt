import express, { type NextFunction, type Request, type Response } from 'express';
import { env } from './config/env';
import { sequelize } from './database/sequelize';

export function createApp() {
  const app = express();

  app.use(express.json());

  // CORS simples: o frontend roda em outra origem (porta 3000).
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', env.corsOrigin);
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.get('/api/health', async (_req, res) => {
    await sequelize.authenticate();
    res.json({ status: 'ok' });
  });

  app.use((_req, res) => {
    res.status(404).json({ error: 'Rota não encontrada' });
  });

  // Express 5 encaminha para cá os erros lançados em handlers async.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  });

  return app;
}
