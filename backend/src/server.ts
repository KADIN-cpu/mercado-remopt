import { createApp } from './app';
import { env } from './config/env';

createApp().listen(env.port, () => {
  console.log(`API ouvindo na porta ${env.port}`);
});
