/**
 * Endpoint terlindungi ACare — Sprint 04 / Week 5.
 *
 * Token sesi (SecureStore / in-memory di web) dipakai otomatis sebagai
 * `Authorization: Bearer <token>` oleh `http-client`. Modul ini memakai
 * kontrak `GET /auth/me` dari `docs/openapi.yaml`.
 *
 * Catatan jujur: selama backend belum dikonfigurasi (`EXPO_PUBLIC_API_URL`
 * kosong), respons 200 berasal dari SIMULASI LOKAL yang tetap memeriksa
 * keberadaan token. Bukan server, bukan JWT, dan bukan otorisasi produksi.
 */

import { ApiResult, apiFailure, apiSuccess } from './api-types';
import { isHttpConfigured } from './http/http-config';
import { requestProtectedJson } from './http/http-client';
import { loadSession } from './session-storage';

/** Profil terlindungi yang tampil di UI (dari `AuthUserDTO`). */
export interface ProtectedProfile {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface ProtectedApiResult {
  result: ApiResult<ProtectedProfile>;
  /** `server` = HTTP nyata; `simulation` = lokal tanpa backend. */
  source: 'server' | 'simulation';
}

/** Validasi bentuk `{ user: AuthUserDTO }` sebelum dipakai UI. */
function parseProtectedProfile(value: unknown): ProtectedProfile | null {
  if (!value || typeof value !== 'object') return null;
  const envelope = value as { user?: unknown };
  if (!envelope.user || typeof envelope.user !== 'object') return null;

  const user = envelope.user as Record<string, unknown>;
  if (
    typeof user.id !== 'string' ||
    typeof user.email !== 'string' ||
    typeof user.full_name !== 'string' ||
    typeof user.role !== 'string'
  ) {
    return null;
  }
  return {
    id: user.id,
    name: user.full_name,
    email: user.email,
    role: user.role,
  };
}

/**
 * Ambil profil milik token aktif.
 * Tanpa token → 401 lokal, tidak mengarang respons server.
 */
export async function getProtectedProfile(): Promise<ProtectedApiResult> {
  const session = await loadSession();
  if (!session?.token) {
    return {
      result: apiFailure(
        'UNAUTHORIZED',
        'Token tidak tersedia. Login terlebih dahulu.',
        401
      ),
      source: 'simulation',
    };
  }

  if (!isHttpConfigured()) {
    return {
      result: apiSuccess<ProtectedProfile>(
        {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          role: session.user.role,
        },
        200
      ),
      source: 'simulation',
    };
  }

  const response = await requestProtectedJson({ path: '/auth/me', method: 'GET' });
  if (!response.ok) return { result: response, source: 'server' };

  const profile = parseProtectedProfile(response.data);
  if (!profile) {
    return {
      result: apiFailure(
        'SERVER_ERROR',
        'Format profil dari server tidak dikenali.',
        response.status
      ),
      source: 'server',
    };
  }
  return {
    result: apiSuccess<ProtectedProfile>(profile, response.status),
    source: 'server',
  };
}
