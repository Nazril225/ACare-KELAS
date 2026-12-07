/**
 * Mock database in-process untuk lapisan service ACare.
 *
 * Menyimpan data dalam bentuk DTO (meniru penyimpanan sisi server). Data awal
 * di-seed dari konstanta `@/constants/acare-data` sehingga TIDAK ada duplikasi
 * sumber kebenaran — konstanta tetap satu-satunya sumber seed.
 *
 * Seluruh akses bersifat in-memory; tidak ada I/O jaringan.
 */

import {
  INITIAL_CUSTOMERS,
  INITIAL_ORDERS,
  SERVICES_DATA,
  TECHNICIANS_DATA,
} from '@/constants/acare-data';
import {
  CustomerDTO,
  OrderDTO,
  ServiceDTO,
  TechnicianDTO,
} from '../acare-dto';
import {
  toCustomerDTO,
  toOrderDTO,
  toServiceDTO,
  toTechnicianDTO,
} from '../acare-mapper';

/** Latensi simulasi jaringan (milidetik) untuk setiap operasi mock. */
export const MOCK_LATENCY_MS = 250;

/** Tunda eksekusi untuk meniru latensi jaringan. */
export function delay(ms: number = MOCK_LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export type SimulationMode = 'online' | 'offline' | 'server-error';

let simulationMode: SimulationMode = 'online';

export function getSimulationMode(): SimulationMode {
  return simulationMode;
}

export function setSimulationMode(mode: SimulationMode): void {
  simulationMode = mode;
}

export function resetSimulationMode(): void {
  simulationMode = 'online';
}

interface MockState {
  services: ServiceDTO[];
  customers: CustomerDTO[];
  technicians: TechnicianDTO[];
  orders: OrderDTO[];
  /** Nomor urut terakhir yang dipakai untuk ID pesanan. */
  orderSeq: number;
  /** Nomor urut terakhir yang dipakai untuk ID pelanggan. */
  customerSeq: number;
}

/** Ambil nomor urut terbesar dari ID pesanan berformat "AC-YYYY-NNN". */
function computeOrderSeq(orders: OrderDTO[]): number {
  return orders.reduce((max, order) => {
    const match = /^AC-\d{4}-(\d+)$/.exec(order.id);
    if (!match) return max;
    const num = Number.parseInt(match[1], 10);
    return Number.isFinite(num) && num > max ? num : max;
  }, 0);
}

/** Ambil nomor urut terbesar dari ID pelanggan berformat "cust-N". */
function computeCustomerSeq(customers: CustomerDTO[]): number {
  return customers.reduce((max, customer) => {
    const match = /^cust-(\d+)$/.exec(customer.id);
    if (!match) return max;
    const num = Number.parseInt(match[1], 10);
    return Number.isFinite(num) && num > max ? num : max;
  }, 0);
}

/** Buat state awal dari konstanta seed (konversi model → DTO). */
function seed(): MockState {
  const orders = INITIAL_ORDERS.map(toOrderDTO);
  const customers = INITIAL_CUSTOMERS.map(toCustomerDTO);
  return {
    services: SERVICES_DATA.map(toServiceDTO),
    customers,
    technicians: TECHNICIANS_DATA.map(toTechnicianDTO),
    orders,
    orderSeq: computeOrderSeq(orders),
    customerSeq: computeCustomerSeq(customers),
  };
}

let state: MockState = seed();

/** Akses state mock saat ini (untuk dibaca/ditulis oleh mock-service). */
export function db(): MockState {
  return state;
}

/** Kembalikan state ke kondisi seed awal (berguna untuk pengujian). */
export function resetMockDb(): void {
  state = seed();
}

/**
 * Hasilkan ID pesanan unik berikutnya, format "AC-YYYY-NNN".
 * Berbasis nomor urut (bukan jumlah array) agar tidak bentrok setelah
 * pembatalan atau celah data.
 */
export function nextOrderId(): string {
  state.orderSeq += 1;
  const year = new Date().getFullYear();
  return `AC-${year}-${String(state.orderSeq).padStart(3, '0')}`;
}

/**
 * Hasilkan ID pelanggan unik berikutnya, format "cust-N".
 * Berbasis nomor urut agar tidak bentrok dengan pelanggan seed (cust-1..).
 */
export function nextCustomerId(): string {
  state.customerSeq += 1;
  return `cust-${state.customerSeq}`;
}

/**
 * Tambahkan pelanggan baru ke state mock (dipakai alur registrasi).
 * Mengembalikan salinan DTO agar pemanggil tidak memegang referensi state.
 */
export function addCustomer(customer: CustomerDTO): CustomerDTO {
  state.customers = [...state.customers, { ...customer }];
  return { ...customer };
}
