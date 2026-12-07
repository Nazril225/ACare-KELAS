/**
 * Facade autentikasi ACare (Fase 5A) — kontrak konsisten dengan `acareService`.
 *
 * Posisi lapisan:
 *  - verifikasi kredensial      → `mock/auth` (in-process, simulasi kuliah)
 *  - memvalidasi hasil          → `auth-mapper` (runtime guard)
 *  - persistensi sesi           → `session-storage` (SecureStore native /
 *                                 in-memory web)
 *
 * Semua metode mengembalikan `ApiResult` (atau sesi yang sudah tervalidasi),
 * sehingga pemanggil tidak perlu tahu kalau backend-nya palsu/mock.
 */

import { AuthCredentials, AuthSession, AuthUser, RegisterInput } from '@/types/auth';
import { ApiResult, apiFailure, apiSuccess } from './api-types';
import { parseAuthSession } from './auth-mapper';
import { mockAuth } from './mock/acare-auth-mock';
import { isHttpMode } from './service-config';
import { clearSession, loadSession } from './session-storage';

export interface AuthService {
  /**
   * Verifikasi kredensial (simulasi lokal).
   * @returns Sesi sah; `ok:false` dengan kode 401/422 bila kredensial tidak valid.
   */
  login(credentials: AuthCredentials): Promise<ApiResult<AuthSession>>;
  /**
   * Registrasi pelanggan baru (simulasi lokal, in-memory).
   * Role akun SELALU `customer`; email duplikat → 409.
   * Pada mode HTTP: gagal unavailable (`NETWORK_ERROR`, status 0) — adapter HTTP
   * tidak punya kontrak register, jadi tidak ada endpoint yang dikarang dan
   * tidak ada fallback diam-diam ke mock.
   * @returns `AuthUser` pelanggan yang dibuat; `ok:false` 422/409 bila tidak valid
   * atau unavailable bila mode HTTP.
   */
  register(input: RegisterInput): Promise<ApiResult<AuthUser>>;
  /** Hapus sesi yang tersimpan (SecureStore native / memori web). */
  logout(): Promise<ApiResult<null>>;
  /** Pulihkan sesi tersimpan; `null` bila tidak ada / tidak valid. */
  getStoredSession(): Promise<AuthSession | null>;
}

export const authService: AuthService = {
  async login(credentials) {
    const result = await mockAuth.login(credentials);
    if (!result.ok) return result;
    // Validasi ulang bentuk sesi sebelum dianggap sah dan dipersistenkan.
    const parsed = parseAuthSession(result.data);
    return parsed.ok ? apiSuccess(parsed.data, result.status) : parsed;
  },

  async register(input) {
    // Mode HTTP (D7): adapter HTTP adalah stub tanpa kontrak register — gagal
    // unavailable mengikuti pola `httpUnavailable()` di acare-service.ts.
    // Tanpa mengaktifkan HTTP, tanpa endpoint karangan, tanpa sukses palsu.
    if (isHttpMode()) {
      return apiFailure(
        'NETWORK_ERROR',
        'Registrasi belum tersedia pada mode HTTP.',
        0
      );
    }
    // Registrasi tidak membuat sesi; hanya membuat akun + profil pelanggan.
    return mockAuth.register(input);
  },

  async logout() {
    await clearSession();
    return apiSuccess(null);
  },

  async getStoredSession() {
    return loadSession();
  },
};