import { PrismaService } from '../src/prisma/prisma.service.js';
import { seedDatabase, SENTINEL_ORDER_ID } from '../prisma/seed.js';

interface Snapshot {
  users: number;
  customers: number;
  technicians: number;
  services: number;
  orders: number;
  sentinel: {
    id: string;
    customerName: string;
    createdAt: string;
    updatedAt: string;
  } | null;
}

async function snapshot(prisma: PrismaService): Promise<Snapshot> {
  const [users, customers, technicians, services, orders, sentinel] = await Promise.all([
    prisma.user.count(),
    prisma.customer.count(),
    prisma.technician.count(),
    prisma.service.count(),
    prisma.order.count(),
    prisma.order.findUnique({
      where: { id: SENTINEL_ORDER_ID },
      select: {
        id: true,
        customerName: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
  ]);

  return {
    users,
    customers,
    technicians,
    services,
    orders,
    sentinel: sentinel
      ? {
          id: sentinel.id,
          customerName: sentinel.customerName,
          createdAt: sentinel.createdAt.toISOString(),
          updatedAt: sentinel.updatedAt.toISOString(),
        }
      : null,
  };
}

describe('seed idempotency (e2e)', () => {
  const prisma = new PrismaService();

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('produces the same database state when run twice and preserves the sentinel', async () => {
    await seedDatabase(prisma);
    const first = await snapshot(prisma);

    await seedDatabase(prisma);
    const second = await snapshot(prisma);

    expect(first.users).toBeGreaterThanOrEqual(3);
    expect(first.customers).toBeGreaterThanOrEqual(3);
    expect(first.technicians).toBeGreaterThanOrEqual(3);
    expect(first.services).toBeGreaterThanOrEqual(5);
    expect(first.orders).toBeGreaterThanOrEqual(7);
    expect(first.sentinel).not.toBeNull();
    expect(second).toEqual(first);
  });
});
