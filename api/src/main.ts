import './set-timezone';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  app.use(helmet());
  app.use(cookieParser());
  app.enableCors(configService.get('cors'));
  app.enableShutdownHooks();

  // Swagger (disabled in production)
  if (configService.get('NODE_ENV') !== 'production') {
    const openapi = configService.get<{ title: string; description: string; version: string }>(
      'openapi',
    )!;
    const config = new DocumentBuilder()
      .setTitle(openapi.title)
      .setDescription(openapi.description)
      .setVersion(openapi.version)
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document);
  }

  const port = configService.get<number>('API_PORT') ?? 4000;
  await app.listen(port);

  Logger.log(`🚀 API running on http://localhost:${port}`, 'Bootstrap');
  if (configService.get('NODE_ENV') !== 'production') {
    Logger.log(`📚 Swagger UI: http://localhost:${port}/docs`, 'Bootstrap');
  }
}

bootstrap();
