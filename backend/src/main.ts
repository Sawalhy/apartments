import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { API_GLOBAL_PREFIX } from './app.constants';
import { AppModule } from './app.module';
import { EnvironmentVariables } from './common/config/env.validation';
import { requestLogger } from './common/middleware/request-logger.middleware';
import { buildOpenApiDocument } from './swagger';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix(API_GLOBAL_PREFIX);
  app.use(requestLogger());
  app.enableShutdownHooks();

  SwaggerModule.setup('api/docs', app, buildOpenApiDocument(app), {
    customSiteTitle: 'Nawy Apartments API — Docs',
    jsonDocumentUrl: 'api/docs-json',
  });

  const config = app.get(ConfigService<EnvironmentVariables, true>);
  const port = config.get('PORT', { infer: true });

  await app.listen(port, '0.0.0.0');
  Logger.log(
    `API ready at http://localhost:${port}/api/v1 — Swagger UI at http://localhost:${port}/api/docs`,
    'Bootstrap',
  );
}

void bootstrap();
