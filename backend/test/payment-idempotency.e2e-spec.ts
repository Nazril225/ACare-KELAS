import {
  OrderStatus,
  PaymentAttemptStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  ServiceType,
} from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { seedDatabase } from '../prisma/seed.js';

const TEMP_ORDER_IDS = ['AC-2026-991', 'AC-2026-992'] as const;

class RollbackForTest extends Error {}

function orderData(id: string) {
  return {
    id,
    customerId: 'cust-1',
    serviceId: 'srv-1',
    technicianId: 'tech-1',
    customerName: 'Ahmad Fauzi',
    customerPhone: '0812-9876-5432',
    serviceType: ServiceType.CUCI_AC,
    price: '75000.00',
    serviceDate: new Date('2026-11-20T00:00:00.000Z'),
    serviceTime: '10:00',
    address: 'Jl. Merpati Indah No. 12, Sukolilo, Surabaya',
    addressNote: null,
    complaints: 'Fixtures sementara untuk pengujian idempotensi pembayaran.',
    status: OrderStatus.AWAITING_CONFIRMATION,
    paymentMethod: PaymentMethod.QRIS,
    paymentStatus: PaymentStatus.UNPAID,
    technicianSnapshotId: 'tech-1',
    technicianName: 'Budi Santoso',
    technicianRating: '4.90',
    technicianSpecialization: 'Inverter & Diagnosa Kelistrikan',
    technicianAvailability: 'AVAILABLE' as const,
    technicianNotes: null,
    paidAt: null,
    cancelledAt: null,
    cancellationReason: null,
    acUnitsCount: 1,
    createdAt: new Date('2026-11-17T00:00:00.000Z'),
    updatedAt: new Date('2026-11-17T00:00:00.000Z'),
  };
}

function attemptData(orderId: string, reference: string, idempotencyKey: string) {
  return {
    orderId,
    idempotencyKey,
    reference,
    amount: '75000.00',
    method: PaymentMethod.QRIS,
    status: PaymentAttemptStatus.SUCCEEDED,
    createdAt: new Date('2026-11-17T00:00:00.000Z'),
    updatedAt: new Date('2026-11-17T00:00:00.000Z'),
  };
}

async function cleanupTempRows(prisma: PrismaService): Promise<void> {
  await prisma.paymentAttempt.deleteMany({
    where: { orderId: { in: [...TEMP_ORDER_IDS] } },
  });
  await prisma.order.deleteMany({
    where: { id: { in: [...TEMP_ORDER_IDS] } },
  });
}

describe('payment idempotency (database level, e2e)', () => {
  const prisma = new PrismaService();

  beforeAll(async () => {
    await prisma.$connect();
    await cleanupTempRows(prisma);
    await seedDatabase(prisma);
  });

  afterEach(async () => {
    await cleanupTempRows(prisma);
  });

  afterAll(async () => {
    await cleanupTempRows(prisma);
    await prisma.$disconnect();
  });

  it('P1: rejects a duplicate idempotency key for the same order with P2002 and rolls back', async () => {
    const orderId = TEMP_ORDER_IDS[0];
    let thrown: unknown;

    try {
      await prisma.$transaction(
        async (tx) => {
          await tx.order.create({ data: orderData(orderId) });
          await tx.paymentAttempt.create({
            data: attemptData(orderId, 'TEST-P1-A', `payment:${orderId}`),
          });
          await tx.paymentAttempt.create({
            data: attemptData(orderId, 'TEST-P1-B', `payment:${orderId}`),
          });
        },
        { timeout: 30_000 },
      );
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
    expect((thrown as Prisma.PrismaClientKnownRequestError).code).toBe('P2002');

    const leftoverOrders = await prisma.order.findMany({
      where: { id: { in: [...TEMP_ORDER_IDS] } },
      select: { id: true },
    });
    const leftoverAttempts = await prisma.paymentAttempt.findMany({
      where: { orderId: { in: [...TEMP_ORDER_IDS] } },
      select: { id: true },
    });
    expect(leftoverOrders).toHaveLength(0);
    expect(leftoverAttempts).toHaveLength(0);
  });

  it('P2: allows the same literal idempotency key on different orders and rolls back cleanly', async () => {
    const firstOrderId = TEMP_ORDER_IDS[0];
    const secondOrderId = TEMP_ORDER_IDS[1];
    const sharedKey = 'payment:shared-test';

    await expect(
      prisma.$transaction(
        async (tx) => {
          await tx.order.create({ data: orderData(firstOrderId) });
          await tx.order.create({ data: orderData(secondOrderId) });
          await tx.paymentAttempt.create({
            data: attemptData(firstOrderId, 'TEST-P2-A', sharedKey),
          });
          await tx.paymentAttempt.create({
            data: attemptData(secondOrderId, 'TEST-P2-B', sharedKey),
          });
          throw new RollbackForTest('intentional rollback');
        },
        { timeout: 30_000 },
      ),
    ).rejects.toBeInstanceOf(RollbackForTest);

    const leftoverOrders = await prisma.order.findMany({
      where: { id: { in: [...TEMP_ORDER_IDS] } },
      select: { id: true },
    });
    const leftoverAttempts = await prisma.paymentAttempt.findMany({
      where: { orderId: { in: [...TEMP_ORDER_IDS] } },
      select: { id: true },
    });
    expect(leftoverOrders).toHaveLength(0);
    expect(leftoverAttempts).toHaveLength(0);
  });
});
