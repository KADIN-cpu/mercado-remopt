import express from 'express';
import { env } from './config/env';
import { sequelize } from './database/sequelize';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { adminRoutes } from './routes/adminRoutes';
import { authRoutes } from './routes/authRoutes';
import { orderRoutes } from './routes/orderRoutes';
import { productRoutes } from './routes/productRoutes';
import { shippingRoutes } from './routes/shippingRoutes';

export function createApp() {
  const app = express();

  // CORS simples: o frontend roda em outra origem (porta 3000).
  // Vem antes do express.json() para que até erros de JSON cheguem legíveis ao navegador.
  // Allow-Credentials permite que o navegador envie o cookie de sessão.
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', env.corsOrigin);
    res.header('Access-Control-Allow-Credentials', 'true');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.header('Vary', 'Origin');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  // 1 MB para caber a foto de perfil (já reduzida no navegador) no cadastro.
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (_req, res) => {
    await sequelize.authenticate();
    res.json({ status: 'ok' });
  });

  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/shipping', shippingRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
