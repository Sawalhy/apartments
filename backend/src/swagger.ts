import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

/**
 * Single source of truth for the OpenAPI document — used both by main.ts
 * (to serve Swagger UI) and by scripts/export-openapi.ts (to commit the spec).
 */
export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Nawy Apartments API')
    .setDescription(
      'REST API for browsing and managing apartment listings.\n\n' +
        'All endpoints are prefixed with `/api/v1`. Errors always use a single ' +
        'envelope shape (see the `ErrorResponseDto` schema). Apartment photos are ' +
        'uploaded directly to S3-compatible object storage via presigned POST ' +
        'policies issued by this API.',
    )
    .setVersion('1.0.0')
    .addTag('apartments', 'Listing, details, creation, and photo uploads')
    .addTag(
      'projects',
      'Real-estate projects (compounds) that apartments belong to',
    )
    .addTag('health', 'Service health probe')
    .build();

  return SwaggerModule.createDocument(app, config, {
    operationIdFactory: (_controllerKey, methodKey) => methodKey,
  });
}
