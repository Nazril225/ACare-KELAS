/**
 * Mock autentikasi ACare (in-process) — SIMULASI KULIAH, BUKAN KEAMANAN.
 *
 * Verifikasi kredensial dilakukan lokal tanpa server:
 *  - Password TIDAK pernah disimpan sebagai plaintext. Yang disimpan hanyalah
 *    `salt + passwordDigest` (SHA-256 nyata via expo-crypto).
 *  - Tetap TIDAK aman secara kriptografis: digest berjalan di klien, dapat
 *    dibaca dari bundle, ruang password demo kecil, dan tanpa rate limiting.
 *  - Tujuannya hanya melatih alur login + disiplin "tanpa plaintext".
 *
 * Error konsisten dengan `ApiResult` (status HTTP semu): 422 validasi,
 * 401 kredensial salah (pesan generik agar tidak membocorkan akun).
 */

import * as Crypto from 'expo-crypto';

import { TECHNICIANS_DATA } from '@/constants/acare-data';
import { DEMO_ACCOUNT_RECORDS } from '@/constants/auth-demo';
import {
  AuthCredentials,
  AuthSession,
  AuthUser,
  DemoAccountRecord,
  RegisterInput,
} from '@/types/auth';
import { ApiResult, apiFailure, apiSuccess } from '../api-types';
import { CustomerDTO } from '../acare-dto';
import { addCustomer, db, nextCustomerId } from './acare-mock-db';

/**
 * Registry akun in-process yang DAPAT bertambah (registrasi pelanggan).
 *
 * Di-seed dari `DEMO_ACCOUNT_RECORDS` (akun demo admin/teknisi/pelanggan) agar
 * perilaku login lama tidak berubah. Akun yang didaftarkan saat runtime bersifat
 * sementara: hilang ketika aplikasi dimulai ulang (tidak ada persistensi).
 */
const accounts: DemoAccountRecord[] = DEMO_ACCOUNT_RECORDS.map((account) => ({
  ...account,
}));

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Perbandingan digest tanpa short-circuit, untuk menghindari bocornya panjang
 * bagian yang cocok (kebiasaan baik; pada demo ini dampaknya tidak signifikan).
 */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/** Hash SHA-256 dari `salt + password` (hex). */
function digestHex(salt: string, password: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, salt + password);
}

/** Salt acak (hex) dari RNG perangkat; dipakai per-akun saat registrasi. */
async function randomSaltHex(): Promise<string> {
  const bytes = await Crypto.getRandomBytesAsync(16);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Bangun AuthUser dari catatan akun demo (tanpa apapun yang bersifat rahasia). */
function resolveUser(record: DemoAccountRecord): AuthUser {
  if (record.role === 'technician') {
    const tech = TECHNICIANS_DATA.find((t) => t.id === record.refId);
    return {
      id: record.refId ?? record.email,
      refId: record.refId,
      name: tech?.name ?? 'Teknisi Demo',
      email: record.email,
      role: 'technician',
      phone: tech?.phone,
    };
  }
  if (record.role === 'customer') {
    // Sumber kebenaran profil pelanggan adalah mock DB (seed + registrasi),
    // sehingga akun yang baru didaftarkan tetap resolve ke profil yang benar.
    const cust = db().customers.find((c) => c.id === record.refId);
    return {
      id: record.refId ?? record.email,
      refId: record.refId,
      name: cust?.full_name ?? 'Pelanggan Demo',
      email: record.email,
      role: 'customer',
      phone: cust?.phone,
      address: cust?.address,
    };
  }
  return {
    id: record.refId ?? 'admin',
    name: 'Administrator ACare',
    email: record.email,
    role: 'admin',
  };
}

export const mockAuth = {
  async login(credentials: AuthCredentials): Promise<ApiResult<AuthSession>> {
    const email = credentials.email.trim().toLowerCase();
    const password = credentials.password;

    if (!isValidEmail(email)) {
      return apiFailure('VALIDATION_ERROR', 'Format email tidak valid.', 422);
    }
    if (!password) {
      return apiFailure('VALIDATION_ERROR', 'Kata sandi wajib diisi.', 422);
    }

    const record = accounts.find((a) => a.email.toLowerCase() === email);
    if (!record) {
      return apiFailure('UNAUTHORIZED', 'Email atau password salah.', 401);
    }

    const digest = await digestHex(record.salt, password);
    if (!safeEqual(digest, record.passwordDigest)) {
      return apiFailure('UNAUTHORIZED', 'Email atau password salah.', 401);
    }

    const session: AuthSession = {
      user: resolveUser(record),
      role: record.role,
      // Token opaque SAMARAN untuk latihan alur token; tidak divalidasi siapa pun.
      token: Crypto.randomUUID(),
      issuedAt: new Date().toISOString(),
    };
    return apiSuccess(session);
  },

  /**
   * Registrasi pelanggan baru (simulasi lokal).
   *
   * Aturan:
   *  - Nama, email, password, dan konfirmasi wajib; password minimal 8 karakter.
   *  - Email dinormalisasi (`trim().toLowerCase()`) dan harus unik (409 bila ada).
   *  - Role SELALU `customer` — tidak pernah diambil dari input pengguna.
   *  - Yang disimpan hanya salt + digest SHA-256; tidak ada plaintext.
   *  - Membuat profil pelanggan (CustomerUser) agar login berikutnya resolve benar.
   *
   * @returns `AuthUser` pelanggan yang dibuat (status 201).
   */
  async register(input: RegisterInput): Promise<ApiResult<AuthUser>> {
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    const password = input.password;

    if (!name) {
      return apiFailure('VALIDATION_ERROR', 'Nama lengkap wajib diisi.', 422);
    }
    if (!email) {
      return apiFailure('VALIDATION_ERROR', 'Email wajib diisi.', 422);
    }
    if (!isValidEmail(email)) {
      return apiFailure('VALIDATION_ERROR', 'Format email tidak valid.', 422);
    }
    if (!password) {
      return apiFailure('VALIDATION_ERROR', 'Kata sandi wajib diisi.', 422);
    }
    if (password.length < 8) {
      return apiFailure('VALIDATION_ERROR', 'Kata sandi minimal 8 karakter.', 422);
    }
    if (input.confirmPassword !== password) {
      return apiFailure('VALIDATION_ERROR', 'Konfirmasi kata sandi tidak cocok.', 422);
    }
    if (accounts.some((a) => a.email.toLowerCase() === email)) {
      return apiFailure('CONFLICT', 'Email sudah terdaftar.', 409);
    }

    const salt = await randomSaltHex();
    const passwordDigest = await digestHex(salt, password);

    // Profil pelanggan tersimpan di mock DB (sumber kebenaran yang sama dengan
    // pelanggan seed), dengan ID unik dan refId akun yang konsisten.
    const customerId = nextCustomerId();
    const customer: CustomerDTO = {
      id: customerId,
      full_name: name,
      email,
      phone: (input.phone ?? '').trim(),
      address: (input.address ?? '').trim(),
    };
    addCustomer(customer);

    accounts.push({
      id: `acct-${customerId}`,
      email,
      role: 'customer',
      refId: customerId,
      salt,
      passwordDigest,
    });

    return apiSuccess(
      {
        id: customerId,
        refId: customerId,
        name,
        email,
        role: 'customer',
        phone: customer.phone,
        address: customer.address,
      },
      201
    );
  },
};