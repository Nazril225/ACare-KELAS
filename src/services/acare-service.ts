/**
 * Facade ACareService — titik integrasi masa depan untuk ACareContext.
 *
 * Saat ini seluruh operasi diteruskan ke mock API in-process, divalidasi
 * melalui parser `parse*`, lalu hasil DTO dipetakan ke model aplikasi.
 * Nantinya implementasi dapat diganti (mis. fetch ke server nyata) tanpa
 * mengubah konsumen selama kontrak tetap sama.
 *
 * Fase 2: facade ini menjadi sumber data operasi bagi ACareContext.
 */

import {
  BookingFormData,
  CustomerUser,
  Order,
  OrderStatus,
  ServiceItem,
  Technician,
} from '@/types/acare';
import { ApiResult, apiSuccess } from './api-types';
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

/** Input pembuatan pesanan: data form + identitas pelanggan aktif. */
export type CreateOrderInput = BookingFormData & { customerId: string };

/** Kontrak service yang akan dikonsumsi ACareContext pada fase integrasi. */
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
    payment_method: input.paymentMethod,
    ac_units_count: input.acUnitsCount,
  };
}

export const acareService: ACareService = {
  async getServices() {
    return parseMapListResult(await mockServices.list(), parseServiceList, toServiceItem);
  },

  async getCustomers() {
    return parseMapListResult(await mockCustomers.list(), parseCustomerList, toCustomerUser);
  },

  async getCustomerById(id) {
    return parseMapResult(await mockCustomers.getById(id), parseCustomer, toCustomerUser);
  },

  async getTechnicians() {
    return parseMapListResult(await mockTechnicians.list(), parseTechnicianList, toTechnician);
  },

  async getTechnicianById(id) {
    return parseMapResult(await mockTechnicians.getById(id), parseTechnician, toTechnician);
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
