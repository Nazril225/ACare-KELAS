import 'dotenv/config';
import { hash } from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PrismaClient,
  Role,
  ServiceType,
  TechnicianAvailability,
} from '../src/generated/prisma/client.js';

export const DEMO_PASSWORD = 'acare-2026';
export const SENTINEL_ORDER_ID = 'AC-2026-901';

const FIXTURE_TIME = new Date('2026-09-01T00:00:00.000Z');
const SENTINEL_TIME = new Date('2026-10-02T00:00:00.000Z');
const ALLOWED_DATABASES = new Set(['acare_dev', 'acare_test']);

const SERVICES = [
  {
    id: 'srv-1',
    name: 'Cuci AC',
    shortDesc: 'Pembersihan menyeluruh unit indoor & outdoor agar AC kembali dingin dan udara segar.',
    fullDesc:
      'Layanan cuci AC komprehensif: pencucian filter, blower, evaporator, saluran pembuangan air (drain), serta kondensor outdoor. Mencegah kebocoran dan bau tidak sedap.',
    price: 75_000,
    duration: '45–60 Menit',
    badge: 'Paling Populer',
    icon: 'snowflake',
  },
  {
    id: 'srv-2',
    name: 'Servis AC',
    shortDesc: 'Pengecekan performa sistem, kelistrikan, arus kompresor, dan optimasi suhu.',
    fullDesc:
      'Pemeriksaan menyeluruh: tekanan gas freon, arus kompresor, sensor suhu, kebersihan filter, pelumasan motor fan, dan kelistrikan. Menjaga keawetan dan efisiensi AC.',
    price: 120_000,
    duration: '60–90 Menit',
    badge: 'Direkomendasikan',
    icon: 'wrench.and.screwdriver',
  },
  {
    id: 'srv-3',
    name: 'Isi Freon',
    shortDesc: 'Pengisian ulang gas pendingin R32 / R410A / R22 sesuai spesifikasi unit AC.',
    fullDesc:
      'Pengisian freon AC hingga tekanan standar optimal disertai deteksi kebocoran pada sambungan pipa tembaga (flaring). Menjamin suhu ruangan dingin merata.',
    price: 150_000,
    duration: '30–45 Menit',
    badge: null,
    icon: 'gauge.with.needle',
  },
  {
    id: 'srv-4',
    name: 'Perbaikan AC',
    shortDesc: 'Penanganan kerusakan modul PCB, kebocoran air, kompresor macet, dan sensor.',
    fullDesc:
      'Diagnosa mendalam dan perbaikan komponen rusak: kapasitor, motor swing, pipa bocor, kelistrikan PCB, fan motor. Garansi perbaikan 30 hari.',
    price: 200_000,
    duration: '90–120 Menit',
    badge: 'Garansi 30 Hari',
    icon: 'bolt.shield',
  },
  {
    id: 'srv-5',
    name: 'Bongkar/Pasang AC',
    shortDesc: 'Pemasangan unit AC baru, relokasi, atau pembongkaran AC lama dengan rapi.',
    fullDesc:
      'Pembongkaran unit lama, pemipaan tembaga, pemasangan bracket outdoor & indoor, proses vakum pipa, serta pengetesan sistem pasca instalasi. Bersih dan terstruktur.',
    price: 250_000,
    duration: '120–180 Menit',
    badge: null,
    icon: 'arrow.triangle.2.circlepath',
  },
] as const;

const TECHNICIANS = [
  {
    id: 'tech-1',
    name: 'Budi Santoso',
    phone: '0812-3456-7890',
    rating: 4.9,
    completedJobs: 142,
    status: 'Tersedia',
    specialization: 'Inverter & Diagnosa Kelistrikan',
  },
  {
    id: 'tech-2',
    name: 'Agus Setiawan',
    phone: '0813-8899-7766',
    rating: 4.8,
    completedJobs: 98,
    status: 'Bertugas',
    specialization: 'Pembersihan & Pengisian Freon',
  },
  {
    id: 'tech-3',
    name: 'Rudi Hartono',
    phone: '0821-4455-6677',
    rating: 4.9,
    completedJobs: 165,
    status: 'Bertugas',
    specialization: 'Bongkar Pasang & Piping',
  },
] as const;

const CUSTOMERS = [
  {
    id: 'cust-1',
    name: 'Ahmad Fauzi',
    email: 'ahmad.fauzi@gmail.com',
    phone: '0812-9876-5432',
    address: 'Jl. Merpati Indah No. 12, Sukolilo, Surabaya',
  },
  {
    id: 'cust-2',
    name: 'Siti Rahmawati',
    email: 'siti.rahma@yahoo.com',
    phone: '0819-1234-5678',
    address: 'Perumahan Griya Asri Blok B4 No. 7, Rungkut, Surabaya',
  },
  {
    id: 'cust-3',
    name: 'Dian Pratama',
    email: 'dian.pratama@outlook.com',
    phone: '0857-3344-5566',
    address: 'Apartemen Puncak Kertajaya Tower B Lt. 15, Surabaya',
  },
] as const;

const ORDERS = [
  {
    id: 'AC-2026-001',
    customerId: 'cust-1',
    customerName: 'Ahmad Fauzi',
    customerPhone: '0812-9876-5432',
    serviceType: 'Cuci AC',
    price: 75_000,
    date: '2026-09-27',
    time: '10:00 WIB',
    address: 'Jl. Merpati Indah No. 12, Sukolilo, Surabaya',
    addressNote: 'Pagar putih, samping warung makan Pak Jono',
    complaints: 'Perawatan rutin 3 bulanan. AC sudah mulai kurang dingin.',
    status: 'Selesai',
    technicianId: 'tech-1',
    technicianName: 'Budi Santoso',
    paymentMethod: 'Tunai ke Teknisi',
    paymentStatus: 'Lunas',
    technicianNotes:
      'AC telah dicuci bersih. Tekanan freon stabil 140 psi. Suhu keluar 18 °C. Normal.',
    createdAt: '2026-09-26 14:20',
    acUnitsCount: 1,
  },
  {
    id: 'AC-2026-002',
    customerId: 'cust-2',
    customerName: 'Siti Rahmawati',
    customerPhone: '0819-1234-5678',
    serviceType: 'Servis AC',
    price: 120_000,
    date: '2026-09-29',
    time: '13:00 WIB',
    address: 'Perumahan Griya Asri Blok B4 No. 7, Rungkut, Surabaya',
    addressNote: 'Rumah cat hijau di ujung gang',
    complaints: 'Air menetes deras dari indoor AC kamar utama.',
    status: 'Sedang Dikerjakan',
    technicianId: 'tech-2',
    technicianName: 'Agus Setiawan',
    paymentMethod: 'QRIS',
    paymentStatus: 'Belum Bayar',
    technicianNotes:
      'Sedang pembersihan pipa drainase yang tersumbat lendir kotoran.',
    createdAt: '2026-09-28 09:15',
    acUnitsCount: 1,
  },
  {
    id: 'AC-2026-003',
    customerId: 'cust-1',
    customerName: 'Ahmad Fauzi',
    customerPhone: '0812-9876-5432',
    serviceType: 'Isi Freon',
    price: 150_000,
    date: '2026-09-29',
    time: '15:00 WIB',
    address: 'Jl. Merpati Indah No. 12, Sukolilo, Surabaya',
    addressNote: null,
    complaints: 'Hawa AC ruang tamu hanya hangat. Pipa outdoor tidak berembun.',
    status: 'Teknisi Menuju Lokasi',
    technicianId: 'tech-3',
    technicianName: 'Rudi Hartono',
    paymentMethod: 'Transfer Bank',
    paymentStatus: 'Belum Bayar',
    technicianNotes: null,
    createdAt: '2026-09-29 10:00',
    acUnitsCount: 1,
  },
  {
    id: 'AC-2026-004',
    customerId: 'cust-3',
    customerName: 'Dian Pratama',
    customerPhone: '0857-3344-5566',
    serviceType: 'Perbaikan AC',
    price: 200_000,
    date: '2026-09-30',
    time: '10:00 WIB',
    address: 'Apartemen Puncak Kertajaya Tower B Lt. 15, Surabaya',
    addressNote: 'Minta izin ke sekuriti lobi A terlebih dahulu',
    complaints: 'AC berbunyi berderit keras ketika fan swing berputar.',
    status: 'Dikonfirmasi',
    technicianId: 'tech-1',
    technicianName: 'Budi Santoso',
    paymentMethod: 'QRIS',
    paymentStatus: 'Belum Bayar',
    technicianNotes: null,
    createdAt: '2026-09-29 11:30',
    acUnitsCount: 1,
  },
  {
    id: 'AC-2026-005',
    customerId: 'cust-1',
    customerName: 'Ahmad Fauzi',
    customerPhone: '0812-9876-5432',
    serviceType: 'Bongkar/Pasang AC',
    price: 250_000,
    date: '2026-10-01',
    time: '08:00 WIB',
    address: 'Jl. Merpati Indah No. 12, Sukolilo, Surabaya',
    addressNote: null,
    complaints: 'Ingin memindahkan unit AC dari kamar lantai 1 ke kamar lantai 2.',
    status: 'Menunggu Konfirmasi',
    technicianId: null,
    technicianName: null,
    paymentMethod: 'Tunai ke Teknisi',
    paymentStatus: 'Belum Bayar',
    technicianNotes: null,
    createdAt: '2026-09-29 12:45',
    acUnitsCount: 1,
  },
  {
    id: 'AC-2026-006',
    customerId: 'cust-2',
    customerName: 'Siti Rahmawati',
    customerPhone: '0819-1234-5678',
    serviceType: 'Cuci AC',
    price: 75_000,
    date: '2026-09-25',
    time: '15:00 WIB',
    address: 'Perumahan Griya Asri Blok B4 No. 7, Rungkut, Surabaya',
    addressNote: null,
    complaints: 'AC ruang keluarga berdebu dan berbau.',
    status: 'Dibatalkan',
    technicianId: null,
    technicianName: null,
    paymentMethod: 'Tunai ke Teknisi',
    paymentStatus: 'Belum Bayar',
    technicianNotes:
      'Dibatalkan oleh pelanggan karena ada keperluan mendadak keluar kota.',
    createdAt: '2026-09-24 16:00',
    acUnitsCount: 1,
  },
] as const;

const SERVICE_TYPE_BY_NAME: Record<string, ServiceType> = {
  'Cuci AC': ServiceType.CUCI_AC,
  'Servis AC': ServiceType.SERVIS_AC,
  'Isi Freon': ServiceType.ISI_FREON,
  'Perbaikan AC': ServiceType.PERBAIKAN_AC,
  'Bongkar/Pasang AC': ServiceType.BONGKAR_PASANG_AC,
};

const SERVICE_ID_BY_TYPE: Record<ServiceType, string> = {
  [ServiceType.CUCI_AC]: 'srv-1',
  [ServiceType.SERVIS_AC]: 'srv-2',
  [ServiceType.ISI_FREON]: 'srv-3',
  [ServiceType.PERBAIKAN_AC]: 'srv-4',
  [ServiceType.BONGKAR_PASANG_AC]: 'srv-5',
};

const DURATION_MINUTES: Record<string, number> = {
  '45–60 Menit': 60,
  '60–90 Menit': 90,
  '30–45 Menit': 45,
  '90–120 Menit': 120,
  '120–180 Menit': 180,
};

const TECHNICIAN_AVAILABILITY: Record<string, TechnicianAvailability> = {
  Tersedia: TechnicianAvailability.AVAILABLE,
  Bertugas: TechnicianAvailability.BUSY,
};

const ORDER_STATUS: Record<string, OrderStatus> = {
  Selesai: OrderStatus.COMPLETED,
  'Sedang Dikerjakan': OrderStatus.IN_PROGRESS,
  'Teknisi Menuju Lokasi': OrderStatus.TECHNICIAN_EN_ROUTE,
  Dikonfirmasi: OrderStatus.CONFIRMED,
  'Menunggu Konfirmasi': OrderStatus.AWAITING_CONFIRMATION,
  Dibatalkan: OrderStatus.CANCELLED,
};

const PAYMENT_METHOD: Record<string, PaymentMethod> = {
  'Tunai ke Teknisi': PaymentMethod.CASH_TO_TECHNICIAN,
  'Transfer Bank': PaymentMethod.BANK_TRANSFER,
  QRIS: PaymentMethod.QRIS,
};

function parseWibTimestamp(value: string): Date {
  return new Date(`${value.replace(' ', 'T')}:00+07:00`);
}

function parseServiceDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function stripWib(value: string): string {
  return value.replace(/\s+WIB$/, '');
}

export interface SeedSummary {
  users: number;
  customers: number;
  technicians: number;
  services: number;
  orders: number;
  paymentAttempts: number;
  orderEvents: number;
  sentinelPresent: boolean;
}

export async function seedDatabase(prisma: PrismaClient): Promise<SeedSummary> {
  const passwordHash = await hash(DEMO_PASSWORD);

  await prisma.$transaction(
    async (tx) => {
      const users = [
        {
          id: 'acct-customer',
          email: 'customer@acare.demo',
          passwordHash,
          role: Role.CUSTOMER,
          fullName: 'Ahmad Fauzi',
          createdAt: FIXTURE_TIME,
          updatedAt: FIXTURE_TIME,
        },
        {
          id: 'acct-admin',
          email: 'admin@acare.demo',
          passwordHash,
          role: Role.ADMIN,
          fullName: 'ACare Admin',
          createdAt: FIXTURE_TIME,
          updatedAt: FIXTURE_TIME,
        },
        {
          id: 'acct-technician',
          email: 'technician@acare.demo',
          passwordHash,
          role: Role.TECHNICIAN,
          fullName: 'Budi Santoso',
          createdAt: FIXTURE_TIME,
          updatedAt: FIXTURE_TIME,
        },
      ];

      for (const user of users) {
        await tx.user.upsert({
          where: { id: user.id },
          update: {},
          create: user,
        });
      }

      await tx.customer.upsert({
        where: { id: 'cust-1' },
        update: {},
        create: {
          id: 'cust-1',
          userId: 'acct-customer',
          fullName: CUSTOMERS[0].name,
          email: CUSTOMERS[0].email,
          phone: CUSTOMERS[0].phone,
          address: CUSTOMERS[0].address,
          createdAt: FIXTURE_TIME,
          updatedAt: FIXTURE_TIME,
        },
      });
      await tx.customer.upsert({
        where: { id: 'cust-2' },
        update: {},
        create: {
          id: 'cust-2',
          userId: null,
          fullName: CUSTOMERS[1].name,
          email: CUSTOMERS[1].email,
          phone: CUSTOMERS[1].phone,
          address: CUSTOMERS[1].address,
          createdAt: FIXTURE_TIME,
          updatedAt: FIXTURE_TIME,
        },
      });
      await tx.customer.upsert({
        where: { id: 'cust-3' },
        update: {},
        create: {
          id: 'cust-3',
          userId: null,
          fullName: CUSTOMERS[2].name,
          email: CUSTOMERS[2].email,
          phone: CUSTOMERS[2].phone,
          address: CUSTOMERS[2].address,
          createdAt: FIXTURE_TIME,
          updatedAt: FIXTURE_TIME,
        },
      });

      for (const technician of TECHNICIANS) {
        await tx.technician.upsert({
          where: { id: technician.id },
          update: {},
          create: {
            id: technician.id,
            userId: technician.id === 'tech-1' ? 'acct-technician' : null,
            fullName: technician.name,
            phone: technician.phone,
            rating: technician.rating.toFixed(2),
            completedJobs: technician.completedJobs,
            specialization: technician.specialization,
            availability: TECHNICIAN_AVAILABILITY[technician.status],
            createdAt: FIXTURE_TIME,
            updatedAt: FIXTURE_TIME,
          },
        });
      }

      for (const service of SERVICES) {
        await tx.service.upsert({
          where: { id: service.id },
          update: {},
          create: {
            id: service.id,
            name: SERVICE_TYPE_BY_NAME[service.name],
            shortDesc: service.shortDesc,
            fullDesc: service.fullDesc,
            price: service.price.toFixed(2),
            durationMinutes: DURATION_MINUTES[service.duration],
            badge: service.badge,
            icon: service.icon,
          },
        });
      }

      for (const order of ORDERS) {
        const technician = TECHNICIANS.find((item) => item.id === order.technicianId);
        const serviceType = SERVICE_TYPE_BY_NAME[order.serviceType];
        const createdAt = parseWibTimestamp(order.createdAt);
        const isCancelled = order.status === 'Dibatalkan';

        await tx.order.upsert({
          where: { id: order.id },
          update: {},
          create: {
            id: order.id,
            customerId: order.customerId,
            serviceId: SERVICE_ID_BY_TYPE[serviceType],
            technicianId: order.technicianId,
            customerName: order.customerName,
            customerPhone: order.customerPhone,
            serviceType,
            price: order.price.toFixed(2),
            serviceDate: parseServiceDate(order.date),
            serviceTime: stripWib(order.time),
            address: order.address,
            addressNote: order.addressNote,
            complaints: order.complaints,
            status: ORDER_STATUS[order.status],
            paymentMethod: PAYMENT_METHOD[order.paymentMethod],
            paymentStatus:
              order.paymentStatus === 'Lunas' ? PaymentStatus.PAID : PaymentStatus.UNPAID,
            technicianSnapshotId: technician?.id ?? null,
            technicianName: technician?.name ?? null,
            technicianRating: technician ? technician.rating.toFixed(2) : null,
            technicianSpecialization: technician?.specialization ?? null,
            technicianAvailability: technician
              ? TECHNICIAN_AVAILABILITY[technician.status]
              : null,
            technicianNotes: isCancelled ? null : order.technicianNotes,
            paidAt: null,
            cancelledAt: null,
            cancellationReason: isCancelled ? order.technicianNotes : null,
            acUnitsCount: order.acUnitsCount,
            createdAt,
            updatedAt: createdAt,
          },
        });
      }

      const existingSentinel = await tx.order.findUnique({
        where: { id: SENTINEL_ORDER_ID },
        select: { id: true },
      });
      if (!existingSentinel) {
        await tx.order.create({
          data: {
            id: SENTINEL_ORDER_ID,
            customerId: 'cust-1',
            serviceId: 'srv-1',
            technicianId: 'tech-1',
            customerName: 'Ahmad Fauzi',
            customerPhone: '0812-9876-5432',
            serviceType: ServiceType.CUCI_AC,
            price: '75000.00',
            serviceDate: parseServiceDate('2026-10-02'),
            serviceTime: '10:00',
            address: 'Jl. Merpati Indah No. 12, Sukolilo, Surabaya',
            addressNote: 'Permanent seed sentinel; jangan dihapus.',
            complaints: 'Bukti seed idempoten untuk Tahap 1.',
            status: OrderStatus.COMPLETED,
            paymentMethod: PaymentMethod.CASH_TO_TECHNICIAN,
            paymentStatus: PaymentStatus.PAID,
            technicianSnapshotId: 'tech-1',
            technicianName: 'Budi Santoso',
            technicianRating: '4.90',
            technicianSpecialization: 'Inverter & Diagnosa Kelistrikan',
            technicianAvailability: TechnicianAvailability.AVAILABLE,
            technicianNotes: 'Sentinel permanen untuk pembuktian seed tidak merusak data.',
            paidAt: null,
            cancelledAt: null,
            cancellationReason: null,
            acUnitsCount: 1,
            createdAt: SENTINEL_TIME,
            updatedAt: SENTINEL_TIME,
          },
        });
      }
    },
    { timeout: 30_000 },
  );

  const [users, customers, technicians, services, orders, paymentAttempts, orderEvents, sentinel] =
    await Promise.all([
      prisma.user.count(),
      prisma.customer.count(),
      prisma.technician.count(),
      prisma.service.count(),
      prisma.order.count(),
      prisma.paymentAttempt.count(),
      prisma.orderEvent.count(),
      prisma.order.findUnique({
        where: { id: SENTINEL_ORDER_ID },
        select: { id: true },
      }),
    ]);

  return {
    users,
    customers,
    technicians,
    services,
    orders,
    paymentAttempts,
    orderEvents,
    sentinelPresent: sentinel !== null,
  };
}

function createSeedPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required to run the seed');
  }
  const database = decodeURIComponent(new URL(connectionString).pathname.replace(/^\//, ''));
  if (!ALLOWED_DATABASES.has(database)) {
    throw new Error(`Seed refuses to run against database "${database}"`);
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

async function runSeed(): Promise<void> {
  const prisma = createSeedPrismaClient();
  try {
    const summary = await seedDatabase(prisma);
    console.log(
      `[seed] users=${summary.users} customers=${summary.customers} technicians=${summary.technicians} services=${summary.services} orders=${summary.orders} sentinel=${summary.sentinelPresent} paymentAttempts=${summary.paymentAttempts} orderEvents=${summary.orderEvents}`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv.includes('--run')) {
  runSeed().catch((error: unknown) => {
    console.error('[seed] failed:', error);
    process.exitCode = 1;
  });
}
