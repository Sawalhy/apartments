import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Prisma connects lazily on the first query (no eager $connect here) so the
 * application can boot — and tooling like the OpenAPI export script can run —
 * without a reachable database. Readiness is still surfaced honestly through
 * GET /api/v1/health, which pings the database and returns 503 until it is up.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
