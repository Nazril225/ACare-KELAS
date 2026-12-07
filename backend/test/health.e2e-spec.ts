import { jest } from '@jest/globals';
import { INestApplication, RequestMethod } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { HealthController } from '../src/health/health.controller.js';
import { HealthService } from '../src/health/health.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('GET /health (e2e)', () => {
  let app: INestApplication;
  const prismaMock = {
    isHealthy: jest.fn<() => Promise<boolean>>(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [HealthService, { provide: PrismaService, useValue: prismaMock }],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1', {
      exclude: [{ path: 'health', method: RequestMethod.GET }],
    });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns 200 when the database is reachable', async () => {
    prismaMock.isHealthy.mockResolvedValue(true);

    await request(app.getHttpServer()).get('/health').expect(200).expect({
      status: 'ok',
      database: 'up',
    });
  });

  it('returns 503 when the database probe fails', async () => {
    prismaMock.isHealthy.mockResolvedValue(false);

    await request(app.getHttpServer()).get('/health').expect(503).expect({
      status: 'error',
      database: 'down',
    });
  });

  it('is not exposed under the /api/v1 prefix', async () => {
    await request(app.getHttpServer()).get('/api/v1/health').expect(404);
  });
});
