import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { logRequest } from './common/request-logger.js';

if (existsSync('.env')) {
  process.loadEnvFile();
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // nosniff, HSTS, X-Frame-Options y CSP, y quita X-Powered-By para no anunciar que es Express.
  app.use(helmet());
  app.use(logRequest);
  await app.listen(process.env.PORT ?? 8000);
}
await bootstrap();
