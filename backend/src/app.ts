import express from 'express';
import { env } from './config/env';
import { sequelize } from './database/sequelize';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { orderRoutes } from './routes/orderRoutes';
import { productRoutes } from './routes/productRoutes';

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

  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
