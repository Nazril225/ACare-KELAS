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

import { AuthCredentials, AuthSession } from '@/types/auth';
import { ApiResult, apiSuccess } from './api-types';
import { parseAuthSession } from './auth-mapper';
import { mockAuth } from './mock/acare-auth-mock';
import { clearSession, loadSession } from './session-storage';

export interface AuthService {
  /**
   * Verifikasi kredensial (simulasi lokal).
   * @returns Sesi sah; `ok:false` dengan kode 401/422 bila kredensial tidak valid.
   */
  login(credentials: AuthCredentials): Promise<ApiResult<AuthSession>>;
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

  async logout() {
    await clearSession();
    return apiSuccess(null);
  },

  async getStoredSession() {
    return loadSession();
  },
};