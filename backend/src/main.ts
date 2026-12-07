import 'reflect-metadata';
import { RequestMethod } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api/v1', {
    exclude: [{ path: 'health', method: RequestMethod.GET }],
  });
  app.enableCors({
    origin: config.get<string>('app.corsOrigin') ?? 'http://localhost:8081',
    exposedHeaders: config.get<string>('app.corsExposedHeaders') ?? 'X-Total-Count',
  });

  const port = config.get<number>('app.port') ?? 3000;
  await app.listen(port);
}

bootstrap().catch((error: unknown) => {
  console.error('Failed to start ACare backend:', error);
  process.exitCode = 1;
});
