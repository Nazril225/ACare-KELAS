import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface HealthResult {
  status: 'ok' | 'error';
  database: 'up' | 'down';
}

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<HealthResult> {
    const databaseIsUp = await this.prisma.isHealthy();
    return databaseIsUp
      ? { status: 'ok', database: 'up' }
      : { status: 'error', database: 'down' };
  }
}
