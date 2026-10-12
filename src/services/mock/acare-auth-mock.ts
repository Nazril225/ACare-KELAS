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

import { INITIAL_CUSTOMERS, TECHNICIANS_DATA } from '@/constants/acare-data';
import { DEMO_ACCOUNT_RECORDS } from '@/constants/auth-demo';
import { AuthCredentials, AuthSession, AuthUser, DemoAccountRecord } from '@/types/auth';
import { ApiResult, apiFailure, apiSuccess } from '../api-types';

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
    const cust = INITIAL_CUSTOMERS.find((c) => c.id === record.refId);
    return {
      id: record.refId ?? record.email,
      refId: record.refId,
      name: cust?.name ?? 'Pelanggan Demo',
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

    const record = DEMO_ACCOUNT_RECORDS.find((a) => a.email.toLowerCase() === email);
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
};