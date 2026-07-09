/**
 * Exports the OpenAPI document to <repo root>/openapi.json so the committed
 * spec always matches the code. Run with: npm run openapi:export
 *
 * Placeholder env values let the module graph initialize without a database
 * or object storage: Prisma connects lazily, the storage bucket check only
 * runs for custom endpoints, and seeding is off by default.
 */
process.env.DATABASE_URL ??= 'postgresql://export:export@localhost:5432/export';
process.env.S3_BUCKET ??= 'openapi-export-placeholder';
process.env.S3_ACCESS_KEY ??= 'openapi-export';
process.env.S3_SECRET_KEY ??= 'openapi-export';

import { NestFactory } from '@nestjs/core';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { AppModule } from '../src/app.module';
import { API_GLOBAL_PREFIX } from '../src/app.constants';
import { buildOpenApiDocument } from '../src/swagger';

async function exportOpenApiSpec(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: false });
  app.setGlobalPrefix(API_GLOBAL_PREFIX);

  const document = buildOpenApiDocument(app);
  const outputPath = resolve(__dirname, '../../openapi.json');
  writeFileSync(outputPath, `${JSON.stringify(document, null, 2)}\n`);

  await app.close();
  process.stdout.write(`OpenAPI spec written to ${outputPath}\n`);
}

void exportOpenApiSpec();
