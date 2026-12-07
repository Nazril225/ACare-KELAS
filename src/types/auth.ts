/**
 * Model autentikasi ACare (Fase 5A — Auth Core).
 *
 * PENTING — Autentikasi ini adalah SIMULASI LOKAL untuk demonstrasi kuliah.
 *  - Bukan keamanan produksi.
 *  - Tidak ada server; verifikasi kredensial berjalan di perangkat.
 *  - Tidak menggantikan otorisasi backend sama sekali.
 *
 * Prinsip:
 *  - `AuthUser` dan `AuthSession` TIDAK pernah memuat password/plaintext.
 *  - Plaintext password hanya hidup sebagai argumen `login()` yang sementara
 *    dan dibersihkan setelah dipakai; tidak pernah dipersistenkan.
 *  - Pemilihan role (fitur demo "Ganti Peran") BUKAN autentikasi dan BUKAN
 *    kontrol keamanan.
 */

import { UserRole } from './acare';

/** Peran akun. Sama dengan peran area aplikasi. */
export type AuthRole = UserRole;

/**
 * Profil pengguna dari hasil login, dipakai UI.
 * Sengaja TIDAK memuat field password/passwordHash.
 */
export interface AuthUser {
  /** ID akun (atau refId entitas bila ada, mis. cust-1 / tech-1). */
  id: string;
  /** ID entitas terkait (CustomerUser.id / Technician.id), opsional. */
  refId?: string;
  /** Nama tampilan akun. */
  name: string;
  /** Alamat email yang dipakai untuk login. */
  email: string;
  /** Peran yang ditetapkan dari akun, bukan dipilih pengguna. */
  role: AuthRole;
  /** Nomor telepon (opsional, bila ada di entitas). */
  phone?: string;
  /** Alamat utama (opsional, bila ada di entitas). */
  address?: string;
}

/** Kredensial input login. Hanya bersifat sementara saat pemanggilan. */
export interface AuthCredentials {
  email: string;
  password: string;
}

/**
 * Kredensial input registrasi pelanggan (simulasi lokal).
 *
 * PENTING — tidak ada field `role` di sini: akun baru SELALU berperan
 * `customer`. Pendaftaran mandiri tidak boleh memberikan hak admin/teknisi.
 */
export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  /** Konfirmasi kata sandi; wajib sama dengan `password`. */
  confirmPassword: string;
  /** Opsional; default string kosong. */
  phone?: string;
  /** Opsional; default string kosong. */
  address?: string;
}

/**
 * Sesi autentikasi lokal.
 * Yang dipersistenkan (SecureStore native / in-memory web) hanya objek ini —
 * tidak ada password atau hash di dalamnya.
 */
export interface AuthSession {
  user: AuthUser;
  role: AuthRole;
  /** Token opaque SAMARAN (bukan JWT); tidak divalidasi oleh server mana pun. */
  token: string;
  /** Timestamp penerbitan sesi (ISO 8601). */
  issuedAt: string;
}

/** Status autentikasi aplikasi saat ini. */
export type AuthStatus = 'loading' | 'unauthenticated' | 'authenticated';

/**
 * Catatan akun demo yang disimpan sebagai "server" simulasi.
 * Hanya berisi salt + digest SHA-256 — password plaintext TIDAK ada di sini.
 *
 * Catatan jujur: digest ini tetap TIDAK memberi keamanan karena berjalan di
 * klien, dapat dibaca dari bundle, dan ruang password demo sangat kecil.
 */
export interface DemoAccountRecord {
  id: string;
  email: string;
  role: AuthRole;
  /** ID entitas terkait: CustomerUser.id atau Technician.id. */
  refId?: string;
  /** Salt acak per-akun (hex), dipakai dalam digest. */
  salt: string;
  /** SHA256(salt + password) dalam hex. */
  passwordDigest: string;
}