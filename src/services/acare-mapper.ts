/**
 * Mapper & validator untuk lapisan service ACare.
 *
 * Dua arah:
 *  - toXxxDTO(model) — dipakai mock-db saat men-seed data dari konstanta.
 *  - toXxx(dto)      — dipakai facade untuk mengubah respons server ke model.
 *
 * Validator menangani JSON tak tepercaya: struktur & nilai enum diperiksa
 * sebelum data dianggap sah. Tidak memakai dependency eksternal.
 */

import {
  CustomerUser,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ServiceItem,
  ServiceType,
  Technician,
  TechnicianStatus,
} from '@/types/acare';
import { ApiResult, apiFailure, apiSuccess } from './api-types';
import {
  CustomerDTO,
  OrderDTO,
  ServiceDTO,
  TechnicianAvailabilityDTO,
  TechnicianDTO,
} from './acare-dto';

// ─── Daftar nilai enum yang sah (untuk validasi runtime) ────────────────────

export const SERVICE_TYPES: readonly ServiceType[] = [
  'Cuci AC',
  'Servis AC',
  'Isi Freon',
  'Perbaikan AC',
  'Bongkar/Pasang AC',
];

const ORDER_STATUSES: readonly OrderStatus[] = [
  'Menunggu Konfirmasi',
  'Dikonfirmasi',
  'Teknisi Menuju Lokasi',
  'Sedang Dikerjakan',
  'Selesai',
  'Dibatalkan',
];

export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'Tunai ke Teknisi',
  'Transfer Bank',
  'QRIS',
];

const PAYMENT_STATUSES: readonly PaymentStatus[] = ['Belum Bayar', 'Lunas'];

const AVAILABILITIES: readonly TechnicianAvailabilityDTO[] = [
  'available',
  'busy',
  'off',
];

// ─── Helper pemeriksaan tipe dasar ───────────────────────────────────────────

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isOptionalString(value: unknown): value is string | undefined {
  return value === undefined || isString(value);
}

function isOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[]
): value is T {
  return isString(value) && (allowed as readonly string[]).includes(value);
}

// ─── Pemetaan status teknisi ↔ ketersediaan server ───────────────────────────

function statusToAvailability(status: TechnicianStatus): TechnicianAvailabilityDTO {
  switch (status) {
    case 'Tersedia':
      return 'available';
    case 'Bertugas':
      return 'busy';
    case 'Libur':
      return 'off';
  }
}

function availabilityToStatus(
  availability: TechnicianAvailabilityDTO
): TechnicianStatus {
  switch (availability) {
    case 'available':
      return 'Tersedia';
    case 'busy':
      return 'Bertugas';
    case 'off':
      return 'Libur';
  }
}

// ─── Model → DTO (dipakai saat seed mock-db) ─────────────────────────────────

export function toServiceDTO(m: ServiceItem): ServiceDTO {
  return {
    id: m.id,
    name: m.name,
    short_desc: m.shortDesc,
    full_desc: m.fullDesc,
    price: m.price,
    duration: m.duration,
    badge: m.badge,
    icon: m.icon,
  };
}

export function toCustomerDTO(m: CustomerUser): CustomerDTO {
  return {
    id: m.id,
    full_name: m.name,
    email: m.email,
    phone: m.phone,
    address: m.address,
  };
}

export function toTechnicianDTO(m: Technician): TechnicianDTO {
  return {
    id: m.id,
    full_name: m.name,
    phone: m.phone,
    rating: m.rating,
    completed_jobs: m.completedJobs,
    availability: statusToAvailability(m.status),
    specialization: m.specialization,
  };
}

export function toOrderDTO(m: Order): OrderDTO {
  return {
    id: m.id,
    customer_id: m.customerId,
    customer_name: m.customerName,
    customer_phone: m.customerPhone,
    service_type: m.serviceType,
    price: m.price,
    service_date: m.date,
    service_time: m.time,
    address: m.address,
    address_note: m.addressNote,
    complaints: m.complaints,
    photo_uri: m.photoUri,
    status: m.status,
    technician_id: m.technicianId,
    technician_name: m.technicianName,
    payment_method: m.paymentMethod,
    payment_status: m.paymentStatus,
    technician_notes: m.technicianNotes,
    created_at: m.createdAt,
    ac_units_count: m.acUnitsCount,
  };
}

// ─── DTO → Model (dipakai facade) ────────────────────────────────────────────

export function toServiceItem(d: ServiceDTO): ServiceItem {
  return {
    id: d.id,
    name: d.name as ServiceType,
    shortDesc: d.short_desc,
    fullDesc: d.full_desc,
    price: d.price,
    duration: d.duration,
    badge: d.badge,
    icon: d.icon,
  };
}

export function toCustomerUser(d: CustomerDTO): CustomerUser {
  return {
    id: d.id,
    name: d.full_name,
    email: d.email,
    phone: d.phone,
    address: d.address,
  };
}

export function toTechnician(d: TechnicianDTO): Technician {
  return {
    id: d.id,
    name: d.full_name,
    phone: d.phone,
    rating: d.rating,
    completedJobs: d.completed_jobs,
    status: availabilityToStatus(d.availability),
    specialization: d.specialization,
  };
}

export function toOrder(d: OrderDTO): Order {
  return {
    id: d.id,
    customerId: d.customer_id,
    customerName: d.customer_name,
    customerPhone: d.customer_phone,
    serviceType: d.service_type as ServiceType,
    price: d.price,
    date: d.service_date,
    time: d.service_time,
    address: d.address,
    addressNote: d.address_note,
    complaints: d.complaints,
    photoUri: d.photo_uri,
    status: d.status as OrderStatus,
    technicianId: d.technician_id,
    technicianName: d.technician_name,
    paymentMethod: d.payment_method as PaymentMethod,
    paymentStatus: d.payment_status as PaymentStatus,
    technicianNotes: d.technician_notes,
    createdAt: d.created_at,
    acUnitsCount: d.ac_units_count,
  };
}

// ─── Validator (type guard) untuk JSON tak tepercaya ─────────────────────────

export function isServiceDTO(value: unknown): value is ServiceDTO {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isOneOf(value.name, SERVICE_TYPES) &&
    isString(value.short_desc) &&
    isString(value.full_desc) &&
    isNumber(value.price) &&
    isString(value.duration) &&
    isOptionalString(value.badge) &&
    isString(value.icon) &&
    isOptionalString(value.created_at)
  );
}

export function isCustomerDTO(value: unknown): value is CustomerDTO {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.full_name) &&
    isString(value.email) &&
    isString(value.phone) &&
    isString(value.address)
  );
}

export function isTechnicianDTO(value: unknown): value is TechnicianDTO {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.full_name) &&
    isString(value.phone) &&
    isNumber(value.rating) &&
    isNumber(value.completed_jobs) &&
    isOneOf(value.availability, AVAILABILITIES) &&
    isString(value.specialization) &&
    isOptionalString(value.updated_at)
  );
}

export function isOrderDTO(value: unknown): value is OrderDTO {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.customer_id) &&
    isString(value.customer_name) &&
    isString(value.customer_phone) &&
    isOneOf(value.service_type, SERVICE_TYPES) &&
    isNumber(value.price) &&
    isString(value.service_date) &&
    isString(value.service_time) &&
    isString(value.address) &&
    isOptionalString(value.address_note) &&
    isString(value.complaints) &&
    isOptionalString(value.photo_uri) &&
    isOneOf(value.status, ORDER_STATUSES) &&
    isOptionalString(value.technician_id) &&
    isOptionalString(value.technician_name) &&
    isOneOf(value.payment_method, PAYMENT_METHODS) &&
    isOneOf(value.payment_status, PAYMENT_STATUSES) &&
    isOptionalString(value.technician_notes) &&
    isString(value.created_at) &&
    isNumber(value.ac_units_count) &&
    isOptionalString(value.updated_at)
  );
}

// ─── Parser: JSON tak tepercaya → ApiResult ──────────────────────────────────

export function parseServiceList(json: unknown): ApiResult<ServiceDTO[]> {
  if (!Array.isArray(json) || !json.every(isServiceDTO)) {
    return apiFailure('VALIDATION_ERROR', 'Respons daftar layanan tidak valid.', 422);
  }
  return apiSuccess(json);
}

export function parseCustomerList(json: unknown): ApiResult<CustomerDTO[]> {
  if (!Array.isArray(json) || !json.every(isCustomerDTO)) {
    return apiFailure('VALIDATION_ERROR', 'Respons daftar pelanggan tidak valid.', 422);
  }
  return apiSuccess(json);
}

export function parseTechnicianList(json: unknown): ApiResult<TechnicianDTO[]> {
  if (!Array.isArray(json) || !json.every(isTechnicianDTO)) {
    return apiFailure('VALIDATION_ERROR', 'Respons daftar teknisi tidak valid.', 422);
  }
  return apiSuccess(json);
}

export function parseOrderList(json: unknown): ApiResult<OrderDTO[]> {
  if (!Array.isArray(json) || !json.every(isOrderDTO)) {
    return apiFailure('VALIDATION_ERROR', 'Respons daftar pesanan tidak valid.', 422);
  }
  return apiSuccess(json);
}

export function parseService(json: unknown): ApiResult<ServiceDTO> {
  if (!isServiceDTO(json)) {
    return apiFailure('VALIDATION_ERROR', 'Respons layanan tidak valid.', 422);
  }
  return apiSuccess(json);
}

export function parseCustomer(json: unknown): ApiResult<CustomerDTO> {
  if (!isCustomerDTO(json)) {
    return apiFailure('VALIDATION_ERROR', 'Respons pelanggan tidak valid.', 422);
  }
  return apiSuccess(json);
}

export function parseTechnician(json: unknown): ApiResult<TechnicianDTO> {
  if (!isTechnicianDTO(json)) {
    return apiFailure('VALIDATION_ERROR', 'Respons teknisi tidak valid.', 422);
  }
  return apiSuccess(json);
}

export function parseOrder(json: unknown): ApiResult<OrderDTO> {
  if (!isOrderDTO(json)) {
    return apiFailure('VALIDATION_ERROR', 'Respons pesanan tidak valid.', 422);
  }
  return apiSuccess(json);
}
