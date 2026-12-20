/**
 * Mock API ACare (in-process).
 *
 * Meniru endpoint RESTful berupa fungsi async yang mengembalikan `ApiResult`
 * (status sukses/gagal). TIDAK terhubung ke server HTTP maupun `fetch`.
 *
 * Semantik bisnis diselaraskan dengan reducer ACareContext:
 *  - create   → status "Menunggu Konfirmasi", paymentStatus "Belum Bayar"
 *  - assign   → order "Menunggu Konfirmasi" → "Dikonfirmasi"; teknisi "Bertugas"
 *  - update   → status "Selesai" → paymentStatus "Lunas"; lepas teknisi bila idle
 *  - cancel   → status "Dibatalkan"; catatan batal; lepas teknisi bila idle
 */

import { OrderStatus } from '@/types/acare';
import { ApiResult, apiFailure, apiSuccess } from '../api-types';
import {
  CreateOrderDTO,
  CustomerDTO,
  OrderDTO,
  ServiceDTO,
  TechnicianDTO,
} from '../acare-dto';
import { PAYMENT_METHODS, SERVICE_TYPES } from '../acare-mapper';
import { db, delay, getSimulationMode, nextOrderId } from './acare-mock-db';

// ─── Helper ──────────────────────────────────────────────────────────────────

/** Timestamp sekarang, format "YYYY-MM-DD HH:mm". */
function nowTimestamp(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

async function maybeSimulateFailure(): Promise<ApiResult<never> | null> {
  const mode = getSimulationMode();
  if (mode === 'online') return null;
  await delay();
  if (mode === 'offline') {
    return apiFailure('NETWORK_ERROR', 'Tidak ada koneksi jaringan.', 0);
  }
  if (mode === 'server-error') {
    return apiFailure('SERVER_ERROR', 'Terjadi kesalahan pada server.', 500);
  }
  return null;
}

/**
 * Lepas teknisi dari status "Bertugas" bila tidak ada lagi pesanan aktif.
 * Teknisi berstatus "Libur" tidak diubah.
 */
function releaseTechnicianIfIdle(
  technicianId: string,
  orders: OrderDTO[],
  technicians: TechnicianDTO[]
): TechnicianDTO[] {
  return technicians.map((t) => {
    if (t.id !== technicianId) return t;
    if (t.availability === 'off') return t;
    const stillHasActive = orders.some(
      (o) =>
        o.technician_id === technicianId &&
        o.status !== 'Selesai' &&
        o.status !== 'Dibatalkan'
    );
    return stillHasActive ? t : { ...t, availability: 'available' };
  });
}

/** Validasi input pembuatan pesanan; kembalikan pesan error atau null. */
function validateCreate(input: CreateOrderDTO): string | null {
  if (!input.customer_id) return 'customer_id wajib diisi.';
  if (!input.customer_name) return 'Nama pelanggan wajib diisi.';
  if (!input.customer_phone) return 'Nomor telepon pelanggan wajib diisi.';
  if (!SERVICE_TYPES.includes(input.service_type as never)) {
    return `service_type tidak dikenal: ${input.service_type}.`;
  }
  if (!PAYMENT_METHODS.includes(input.payment_method as never)) {
    return `payment_method tidak dikenal: ${input.payment_method}.`;
  }
  if (!Number.isInteger(input.ac_units_count) || input.ac_units_count < 1) {
    return 'ac_units_count minimal 1.';
  }
  if (!Number.isFinite(input.price) || input.price < 0) {
    return 'price tidak boleh negatif.';
  }
  if (!input.service_date) return 'service_date wajib diisi.';
  if (!input.service_time) return 'service_time wajib diisi.';
  if (!input.address) return 'Alamat wajib diisi.';
  if (!input.complaints) return 'Keluhan wajib diisi.';
  return null;
}

// ─── Layanan ─────────────────────────────────────────────────────────────────

export const mockServices = {
  async list(): Promise<ApiResult<ServiceDTO[]>> {
    const fail = await maybeSimulateFailure();
    if (fail) return fail as ApiResult<ServiceDTO[]>;
    await delay();
    return apiSuccess(db().services.map((s) => ({ ...s })));
  },

  async getById(id: string): Promise<ApiResult<ServiceDTO>> {
    const fail = await maybeSimulateFailure();
    if (fail) return fail as ApiResult<ServiceDTO>;
    await delay();
    const found = db().services.find((s) => s.id === id);
    if (!found) {
      return apiFailure('NOT_FOUND', `Layanan ${id} tidak ditemukan.`, 404);
    }
    return apiSuccess({ ...found });
  },
};

// ─── Pelanggan ───────────────────────────────────────────────────────────────

export const mockCustomers = {
  async list(): Promise<ApiResult<CustomerDTO[]>> {
    const fail = await maybeSimulateFailure();
    if (fail) return fail as ApiResult<CustomerDTO[]>;
    await delay();
    return apiSuccess(db().customers.map((c) => ({ ...c })));
  },

  async getById(id: string): Promise<ApiResult<CustomerDTO>> {
    const fail = await maybeSimulateFailure();
    if (fail) return fail as ApiResult<CustomerDTO>;
    await delay();
    const found = db().customers.find((c) => c.id === id);
    if (!found) {
      return apiFailure('NOT_FOUND', `Pelanggan ${id} tidak ditemukan.`, 404);
    }
    return apiSuccess({ ...found });
  },
};

// ─── Teknisi ─────────────────────────────────────────────────────────────────

export const mockTechnicians = {
  async list(): Promise<ApiResult<TechnicianDTO[]>> {
    const fail = await maybeSimulateFailure();
    if (fail) return fail as ApiResult<TechnicianDTO[]>;
    await delay();
    return apiSuccess(db().technicians.map((t) => ({ ...t })));
  },

  async getById(id: string): Promise<ApiResult<TechnicianDTO>> {
    const fail = await maybeSimulateFailure();
    if (fail) return fail as ApiResult<TechnicianDTO>;
    await delay();
    const found = db().technicians.find((t) => t.id === id);
    if (!found) {
      return apiFailure('NOT_FOUND', `Teknisi ${id} tidak ditemukan.`, 404);
    }
    return apiSuccess({ ...found });
  },
};

// ─── Pesanan ─────────────────────────────────────────────────────────────────

export const mockOrders = {
  async list(): Promise<ApiResult<OrderDTO[]>> {
    const fail = await maybeSimulateFailure();
    if (fail) return fail as ApiResult<OrderDTO[]>;
    await delay();
    return apiSuccess(db().orders.map((o) => ({ ...o })));
  },

  async getById(id: string): Promise<ApiResult<OrderDTO>> {
    const fail = await maybeSimulateFailure();
    if (fail) return fail as ApiResult<OrderDTO>;
    await delay();
    const found = db().orders.find((o) => o.id === id);
    if (!found) {
      return apiFailure('NOT_FOUND', `Pesanan ${id} tidak ditemukan.`, 404);
    }
    return apiSuccess({ ...found });
  },

  async create(input: CreateOrderDTO): Promise<ApiResult<OrderDTO>> {
    const fail = await maybeSimulateFailure();
    if (fail) return fail as ApiResult<OrderDTO>;
    await delay();

    const problem = validateCreate(input);
    if (problem) {
      return apiFailure('VALIDATION_ERROR', problem, 422);
    }

    const order: OrderDTO = {
      id: nextOrderId(),
      customer_id: input.customer_id,
      customer_name: input.customer_name,
      customer_phone: input.customer_phone,
      service_type: input.service_type,
      price: input.price,
      service_date: input.service_date,
      service_time: input.service_time,
      address: input.address,
      address_note: input.address_note,
      complaints: input.complaints,
      photo_uri: input.photo_uri,
      status: 'Menunggu Konfirmasi',
      payment_method: input.payment_method,
      payment_status: 'Belum Bayar',
      created_at: nowTimestamp(),
      ac_units_count: input.ac_units_count,
    };

    const state = db();
    state.orders = [order, ...state.orders];
    return apiSuccess({ ...order }, 201);
  },

  async updateStatus(
    id: string,
    status: OrderStatus,
    notes?: string
  ): Promise<ApiResult<OrderDTO>> {
    const fail = await maybeSimulateFailure();
    if (fail) return fail as ApiResult<OrderDTO>;
    await delay();

    const state = db();
    const target = state.orders.find((o) => o.id === id);
    if (!target) {
      return apiFailure('NOT_FOUND', `Pesanan ${id} tidak ditemukan.`, 404);
    }

    const updated: OrderDTO = {
      ...target,
      status,
      payment_status: status === 'Selesai' ? 'Lunas' : target.payment_status,
      technician_notes: notes !== undefined ? notes : target.technician_notes,
      updated_at: nowTimestamp(),
    };

    const nextOrders = state.orders.map((o) => (o.id === id ? updated : o));
    let nextTechnicians = state.technicians;
    if (
      (status === 'Selesai' || status === 'Dibatalkan') &&
      target.technician_id
    ) {
      nextTechnicians = releaseTechnicianIfIdle(
        target.technician_id,
        nextOrders,
        state.technicians
      );
    }

    state.orders = nextOrders;
    state.technicians = nextTechnicians;
    return apiSuccess({ ...updated });
  },

  async assignTechnician(
    id: string,
    technicianId: string
  ): Promise<ApiResult<OrderDTO>> {
    const fail = await maybeSimulateFailure();
    if (fail) return fail as ApiResult<OrderDTO>;
    await delay();

    const state = db();
    const target = state.orders.find((o) => o.id === id);
    if (!target) {
      return apiFailure('NOT_FOUND', `Pesanan ${id} tidak ditemukan.`, 404);
    }
    const tech = state.technicians.find((t) => t.id === technicianId);
    if (!tech) {
      return apiFailure(
        'NOT_FOUND',
        `Teknisi ${technicianId} tidak ditemukan.`,
        404
      );
    }

    const updated: OrderDTO = {
      ...target,
      technician_id: tech.id,
      technician_name: tech.full_name,
      status:
        target.status === 'Menunggu Konfirmasi' ? 'Dikonfirmasi' : target.status,
      updated_at: nowTimestamp(),
    };

    state.orders = state.orders.map((o) => (o.id === id ? updated : o));
    state.technicians = state.technicians.map((t) =>
      t.id === tech.id ? { ...t, availability: 'busy' } : t
    );
    return apiSuccess({ ...updated });
  },

  async cancel(id: string, reason?: string): Promise<ApiResult<OrderDTO>> {
    const fail = await maybeSimulateFailure();
    if (fail) return fail as ApiResult<OrderDTO>;
    await delay();

    const state = db();
    const target = state.orders.find((o) => o.id === id);
    if (!target) {
      return apiFailure('NOT_FOUND', `Pesanan ${id} tidak ditemukan.`, 404);
    }

    const updated: OrderDTO = {
      ...target,
      status: 'Dibatalkan',
      technician_notes: reason
        ? `Dibatalkan: ${reason}`
        : 'Dibatalkan atas permintaan.',
      updated_at: nowTimestamp(),
    };

    const nextOrders = state.orders.map((o) => (o.id === id ? updated : o));
    let nextTechnicians = state.technicians;
    if (target.technician_id) {
      nextTechnicians = releaseTechnicianIfIdle(
        target.technician_id,
        nextOrders,
        state.technicians
      );
    }

    state.orders = nextOrders;
    state.technicians = nextTechnicians;
    return apiSuccess({ ...updated });
  },
};
