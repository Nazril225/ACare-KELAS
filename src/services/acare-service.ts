/**
 * Facade ACareService — titik integrasi untuk ACareContext.
 *
 * Transport dipilih secara EKSPLISIT lewat `service-config`:
 *  - `mock` (default) → mock API in-process (perilaku tidak berubah).
 *  - `http`           → adapter HTTP BELUM tersedia; setiap metode stub
 *                       mengembalikan kegagalan yang jelas (bukan fallback
 *                       diam-diam ke mock, tanpa endpoint buatan).
 *
 * Apapun transportnya, hasil selalu divalidasi melalui parser `parse*` lalu
 * dipetakan ke model aplikasi. Selama kontrak yang sama dipertahankan,
 * implementasi transport dapat diganti tanpa mengubah konsumen.
 */

import {
  BookingFormData,
  CustomerUser,
  Order,
  OrderStatus,
  ServiceItem,
  Technician,
} from '@/types/acare';
import { ApiResult, apiFailure, apiSuccess } from './api-types';
import { CreateOrderDTO } from './acare-dto';
import {
  parseCustomer,
  parseCustomerList,
  parseOrder,
  parseOrderList,
  parseServiceList,
  parseTechnician,
  parseTechnicianList,
  toCustomerUser,
  toOrder,
  toServiceItem,
  toTechnician,
} from './acare-mapper';
import {
  mockCustomers,
  mockOrders,
  mockServices,
  mockTechnicians,
} from './mock/acare-mock-service';
import { isHttpMode } from './service-config';
import { isHttpConfigured } from './http/http-config';

/** Input pembuatan pesanan: data form + identitas pelanggan aktif. */
export type CreateOrderInput = BookingFormData & { customerId: string };

/** Kontrak service yang dikonsumsi ACareContext. */
export interface ACareService {
  getServices(): Promise<ApiResult<ServiceItem[]>>;
  getCustomers(): Promise<ApiResult<CustomerUser[]>>;
  getCustomerById(id: string): Promise<ApiResult<CustomerUser>>;
  getTechnicians(): Promise<ApiResult<Technician[]>>;
  getTechnicianById(id: string): Promise<ApiResult<Technician>>;
  getOrders(): Promise<ApiResult<Order[]>>;
  getOrderById(id: string): Promise<ApiResult<Order>>;
  createOrder(input: CreateOrderInput): Promise<ApiResult<Order>>;
  updateOrderStatus(
    id: string,
    status: OrderStatus,
    notes?: string
  ): Promise<ApiResult<Order>>;
  assignTechnician(id: string, technicianId: string): Promise<ApiResult<Order>>;
  cancelOrder(id: string, reason?: string): Promise<ApiResult<Order>>;
}

/**
 * Validasi data DTO respons melalui parser `parse*`, lalu petakan ke model.
 * - Respons gagal diteruskan apa adanya (status & error tidak hilang).
 * - Respons yang tidak lolos validasi runtime menjadi kegagalan parser.
 */
function parseMapResult<D, M>(
  result: ApiResult<unknown>,
  parse: (data: unknown) => ApiResult<D>,
  map: (data: D) => M
): ApiResult<M> {
  if (!result.ok) return result;
  const parsed = parse(result.data);
  return parsed.ok ? apiSuccess(map(parsed.data), result.status) : parsed;
}

/** Varian daftar dari `parseMapResult` (satu kondisi untuk setiap elemen). */
function parseMapListResult<D, M>(
  result: ApiResult<unknown>,
  parse: (data: unknown) => ApiResult<D[]>,
  map: (data: D) => M
): ApiResult<M[]> {
  if (!result.ok) return result;
  const parsed = parse(result.data);
  return parsed.ok ? apiSuccess(parsed.data.map(map), result.status) : parsed;
}

/** Ubah input form menjadi request body DTO (harga = satuan × jumlah unit). */
function toCreateOrderDTO(input: CreateOrderInput): CreateOrderDTO {
  return {
    customer_id: input.customerId,
    customer_name: input.customerName,
    customer_phone: input.customerPhone,
    service_type: input.serviceType,
    price: input.price * input.acUnitsCount,
    service_date: input.date,
    service_time: input.time,
    address: input.address,
    address_note: input.addressNote,
    complaints: input.complaints,
    photo_uri: input.photoUri,
    payment_method: input.paymentMethod,
    ac_units_count: input.acUnitsCount,
  };
}

// ─── Transport: mock (default) ───────────────────────────────────────────────

/** Implementasi ACareService di atas mock API in-process (perilaku Fase 2–5). */
function createMockACareService(): ACareService {
  return {
    async getServices() {
      return parseMapListResult(
        await mockServices.list(),
        parseServiceList,
        toServiceItem
      );
    },

    async getCustomers() {
      return parseMapListResult(
        await mockCustomers.list(),
        parseCustomerList,
        toCustomerUser
      );
    },

    async getCustomerById(id) {
      return parseMapResult(
        await mockCustomers.getById(id),
        parseCustomer,
        toCustomerUser
      );
    },

    async getTechnicians() {
      return parseMapListResult(
        await mockTechnicians.list(),
        parseTechnicianList,
        toTechnician
      );
    },

    async getTechnicianById(id) {
      return parseMapResult(
        await mockTechnicians.getById(id),
        parseTechnician,
        toTechnician
      );
    },

    async getOrders() {
      return parseMapListResult(await mockOrders.list(), parseOrderList, toOrder);
    },

    async getOrderById(id) {
      return parseMapResult(await mockOrders.getById(id), parseOrder, toOrder);
    },

    async createOrder(input) {
      return parseMapResult(
        await mockOrders.create(toCreateOrderDTO(input)),
        parseOrder,
        toOrder
      );
    },

    async updateOrderStatus(id, status, notes) {
      return parseMapResult(
        await mockOrders.updateStatus(id, status, notes),
        parseOrder,
        toOrder
      );
    },

    async assignTechnician(id, technicianId) {
      return parseMapResult(
        await mockOrders.assignTechnician(id, technicianId),
        parseOrder,
        toOrder
      );
    },

    async cancelOrder(id, reason) {
      return parseMapResult(await mockOrders.cancel(id, reason), parseOrder, toOrder);
    },
  };
}

// ─── Transport: HTTP (stub — BELUM tersedia) ────────────────────────────────

/**
 * Kegagalan yang jelas ketika adapter HTTP dipilih tetapi belum tersedia.
 *
 * Kedua kondisi memakai `NETWORK_ERROR` + `status: 0` sesuai konvensi
 * `ApiFailure.status` (0 = tidak ada respons HTTP). Tidak ada request yang
 * dikirim, jadi tidak boleh terlihat seperti respons server nyata:
 *  - base URL belum dikonfigurasi → pesan konfigurasi yang jelas.
 *  - base URL ada tapi adapter belum dibuat → pesan adapter belum tersedia.
 * Bukan fallback diam-diam ke mock, dan tanpa mengarang endpoint/kontrak.
 */
function httpUnavailable(): ApiResult<never> {
  if (!isHttpConfigured()) {
    return apiFailure(
      'NETWORK_ERROR',
      'Base URL API belum dikonfigurasi (EXPO_PUBLIC_API_URL).',
      0
    );
  }
  return apiFailure('NETWORK_ERROR', 'Adapter HTTP belum tersedia.', 0);
}

/**
 * Stub transport HTTP (Fase 6.1). Setiap metode mengembalikan kegagalan yang
 * konsisten; tidak ada endpoint, path, maupun kontrak server yang dikarang.
 * Implementasi nyata menyusul saat backend/kontrak tersedia (fase berikutnya).
 */
function createHttpACareService(): ACareService {
  const unavailable = async (): Promise<ApiResult<never>> => httpUnavailable();
  return {
    getServices: unavailable,
    getCustomers: unavailable,
    getCustomerById: unavailable,
    getTechnicians: unavailable,
    getTechnicianById: unavailable,
    getOrders: unavailable,
    getOrderById: unavailable,
    createOrder: unavailable,
    updateOrderStatus: unavailable,
    assignTechnician: unavailable,
    cancelOrder: unavailable,
  };
}

// ─── Seleksi transport (eksplisit, bukan otomatis) ─────────────────────────────

function selectACareService(): ACareService {
  if (isHttpMode()) return createHttpACareService();
  return createMockACareService();
}

/** Service aktif — mock (default) atau stub HTTP, bergantung `service-config`. */
export const acareService: ACareService = selectACareService();
