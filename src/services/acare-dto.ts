/**
 * Data Transfer Object (DTO) untuk lapisan mock API ACare.
 *
 * DTO merepresentasikan bentuk "JSON server": penamaan snake_case dan dapat
 * memuat field yang tidak dipakai aplikasi (mis. created_at / updated_at).
 * Konversi ke model aplikasi dilakukan oleh acare-mapper.ts.
 *
 * Catatan: DTO sengaja TIDAK mengimpor tipe model. Validasi nilai enum
 * dilakukan di mapper agar DTO tetap berupa data mentah.
 */

/** Ketersediaan teknisi dalam representasi server. */
export type TechnicianAvailabilityDTO = 'available' | 'busy' | 'off';

/** DTO satu jenis layanan AC. */
export interface ServiceDTO {
  id: string;
  name: string;
  short_desc: string;
  full_desc: string;
  price: number;
  duration: string;
  badge?: string;
  icon: string;
  /** Field server-only; dibuang saat dipetakan ke model. */
  created_at?: string;
}

/** DTO profil pelanggan. */
export interface CustomerDTO {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  address: string;
}

/** DTO data master teknisi. */
export interface TechnicianDTO {
  id: string;
  full_name: string;
  phone: string;
  rating: number;
  completed_jobs: number;
  availability: TechnicianAvailabilityDTO;
  specialization: string;
  /** Field server-only; dibuang saat dipetakan ke model. */
  updated_at?: string;
}

/** DTO lengkap satu pesanan. */
export interface OrderDTO {
  id: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  service_type: string;
  price: number;
  service_date: string;
  service_time: string;
  address: string;
  address_note?: string;
  complaints: string;
  photo_uri?: string;
  status: string;
  technician_id?: string;
  technician_name?: string;
  payment_method: string;
  payment_status: string;
  technician_notes?: string;
  created_at: string;
  ac_units_count: number;
  /** Field server-only; dibuang saat dipetakan ke model. */
  updated_at?: string;
}

/**
 * DTO input pembuatan pesanan (request body).
 * Field turunan server (id, status, payment_status, created_at) tidak termasuk
 * karena dihasilkan oleh mock API.
 */
export interface CreateOrderDTO {
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  service_type: string;
  price: number;
  service_date: string;
  service_time: string;
  address: string;
  address_note?: string;
  complaints: string;
  photo_uri?: string;
  payment_method: string;
  ac_units_count: number;
}
