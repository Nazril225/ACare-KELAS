/**
 * HTTP client minimal ACare (Fase 6.0 — fondasi).
 *
 * Pembungkus tipis `fetch` yang mengembalikan `ApiResult` untuk setiap
 * kegagalan HTTP/network/timeout (tidak membiarkan error mentah bocor ke
 * pemanggil), lengkap dengan pemetaan status HTTP ke `ApiErrorCode`. Belum ada
 * endpoint maupun adapter data ACare — mock tetap menjadi implementasi default.
 * Lihat README.
 *
 * Catatan penting:
 *  - Data sukses bertipe `unknown` (JSON mentah TAK TEPERCAYA). Validasi adalah
 *    tanggung jawab pemanggil, mis. lewat parser `parse*` di `acare-mapper.ts`.
 *  - Error tanpa respons HTTP memakai `status: 0` (lihat `ApiFailure`).
 *  - Timeout internal → `TIMEOUT`. Pembatalan oleh PEMANGGIL (via `signal`)
 *    dilempar ulang sebagai AbortError — satu-satunya kasus yang dapat
 *    melempar; itu sinyal kontrol milik pemanggil, bukan kegagalan HTTP.
 *
 * Keterbatasan yang diketahui: HTTP 403 dipetakan ke `UNAUTHORIZED` sementara
 * karena belum ada kode `FORBIDDEN`. Akan ditinjau saat kontrak backend jelas.
 */

import { ApiErrorCode, ApiResult, apiFailure, apiSuccess } from '../api-types';
import { loadSession } from '../session-storage';
import {
  API_BASE_URL,
  DEFAULT_HTTP_TIMEOUT_MS,
  isHttpConfigured,
} from './http-config';

/** Metode HTTP yang didukung pembungkus ini. */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Parameter permintaan HTTP. `path` relatif terhadap base URL. */
export interface HttpRequestOptions {
  /** Path relatif, mis. `'/orders'`. */
  path: string;
  /** Metode HTTP. Default `'GET'`. */
  method?: HttpMethod;
  /** Body opsional; di-`JSON.stringify` bila diisi. */
  body?: unknown;
  /** Header tambahan; `Accept`/`Content-Type` default ditambahkan otomatis. */
  headers?: Record<string, string>;
  /** Sinyal pembatalan dari PEMANGGIL (opsional). */
  signal?: AbortSignal;
  /** Override timeout permintaan (milidetik). */
  timeoutMs?: number;
  /** Lewati sisipan header `Authorization` (mis. endpoint login/register). */
  skipAuth?: boolean;
}

/** Hasil `JSON.parse` yang aman (tidak melempar). */
export type JsonParseOutcome = { ok: true; value: unknown } | { ok: false };

/**
 * Petakan kode status HTTP ke `ApiErrorCode`. Fungsi murni.
 *
 * Pemetaan sementara (tanpa kontrak backend):
 *  - 400, 422            → `VALIDATION_ERROR`
 *  - 401, 403            → `UNAUTHORIZED` (belum ada kode `FORBIDDEN`)
 *  - 404                 → `NOT_FOUND`
 *  - 409                 → `CONFLICT`
 *  - 5xx dan 4xx lainnya → `SERVER_ERROR`
 */
export function mapStatusToErrorCode(status: number): ApiErrorCode {
  if (status === 400 || status === 422) return 'VALIDATION_ERROR';
  if (status === 401 || status === 403) return 'UNAUTHORIZED';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  return 'SERVER_ERROR';
}

/** Parse JSON tanpa melempar; `{ ok:false }` bila teks bukan JSON valid. */
export function parseJsonSafe(text: string): JsonParseOutcome {
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false };
  }
}

/**
 * Serialisasi JSON tanpa melempar; `{ ok:false }` bila nilai tidak dapat
 * diserialisasi (mis. objek sirkular). Dipakai untuk memisahkan kegagalan
 * serialisasi sisi-klien dari kegagalan jaringan.
 */
export function stringifyJsonSafe(
  value: unknown
): { ok: true; value: string } | { ok: false } {
  try {
    const serialized = JSON.stringify(value);

    // `JSON.stringify` dapat mengembalikan `undefined` (fungsi/Symbol di level
    // teratas, dll.) — itu bukan body yang valid, perlakukan sebagai gagal.
    return typeof serialized === 'string'
      ? { ok: true, value: serialized }
      : { ok: false };
  } catch {
    return { ok: false };
  }
}

/** Gabungkan base URL (normalisasi trailing slash) dengan path relatif. */
function joinUrl(baseUrl: string, path: string): string {
  const base = baseUrl.replace(/\/+$/, '');
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${base}${suffix}`;
}

/** Susun header default tanpa menimpa header kustom pemanggil. */
async function buildHeaders(
  options: HttpRequestOptions
): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options.headers,
  };

  // Week 5: token sesi (SecureStore) dipakai otomatis sebagai Bearer token.
  // Header eksplisit dari pemanggil tetap menang; endpoint publik bisa memakai
  // `skipAuth` agar tidak mengirim token.
  const hasAuthorization = Object.keys(headers).some(
    (key) => key.toLowerCase() === 'authorization'
  );
  if (!options.skipAuth && !hasAuthorization) {
    const session = await loadSession();
    if (session?.token) {
      headers.Authorization = `Bearer ${session.token}`;
    }
  }

  const hasContentType = Object.keys(headers).some(
    (key) => key.toLowerCase() === 'content-type'
  );
  if (options.body !== undefined && !hasContentType) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

/** Deteksi error pembatalan (AbortError) tanpa bergantung pada kelas tertentu. */
function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

/** Pesan generik untuk respons gagal (tidak menebak skema error server). */
function httpErrorMessage(status: number): string {
  return `Permintaan ke server gagal (HTTP ${status}).`;
}

/**
 * Jalankan satu permintaan HTTP dan kembalikan `ApiResult<unknown>`.
 *
 * Tidak pernah melempar untuk kegagalan HTTP/network/timeout. Satu-satunya
 * pengecualian: pembatalan oleh pemanggil (`options.signal`) dilempar ulang
 * sebagai AbortError agar dapat dibedakan dari kegagalan lain.
 */
export async function requestJson(
  options: HttpRequestOptions
): Promise<ApiResult<unknown>> {
  if (!isHttpConfigured()) {
    return apiFailure(
      'NETWORK_ERROR',
      'Base URL API belum dikonfigurasi (EXPO_PUBLIC_API_URL).',
      0
    );
  }

  const url = joinUrl(API_BASE_URL as string, options.path);
  const timeoutMs = options.timeoutMs ?? DEFAULT_HTTP_TIMEOUT_MS;

  // Serialisasi body SEBELUM menyiapkan timer/controller: kegagalan serialisasi
  // adalah error sisi-klien (payload tidak valid), BUKAN kegagalan jaringan —
  // tidak boleh diklasifikasikan sebagai NETWORK_ERROR.
  let bodyString: string | undefined;
  if (options.body !== undefined) {
    const serialized = stringifyJsonSafe(options.body);
    if (!serialized.ok) {
      return apiFailure(
        'VALIDATION_ERROR',
        'Body permintaan tidak dapat diserialisasi ke JSON.',
        0
      );
    }
    bodyString = serialized.value;
  }

  const controller = new AbortController();
  let didTimeout = false;

  // Timeout internal menandai dirinya agar dapat dibedakan dari pembatalan
  // yang diminta pemanggil.
  const timeoutId = setTimeout(() => {
    didTimeout = true;
    controller.abort();
  }, timeoutMs);

  // Teruskan pembatalan pemanggil ke controller internal.
  const callerSignal = options.signal;
  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener('abort', onCallerAbort);
    }
  }

  try {
    const response = await fetch(url, {
      method: options.method ?? 'GET',
      headers: await buildHeaders(options),
      body: bodyString,
      signal: controller.signal,
    });

    // Baca body sebagai teks agar respons kosong/non-JSON tidak melempar.
    const rawText = await response.text();

    if (!response.ok) {
      return apiFailure(
        mapStatusToErrorCode(response.status),
        httpErrorMessage(response.status),
        response.status
      );
    }

    if (rawText.trim().length === 0) {
      // Sukses tanpa body (mis. 204): data `null`.
      return apiSuccess<unknown>(null, response.status);
    }

    const parsed = parseJsonSafe(rawText);
    if (!parsed.ok) {
      return apiFailure(
        'SERVER_ERROR',
        'Respons server tidak dapat dibaca (bukan JSON yang valid).',
        response.status
      );
    }

    return apiSuccess<unknown>(parsed.value, response.status);
  } catch (error) {
    if (didTimeout) {
      return apiFailure(
        'TIMEOUT',
        `Permintaan melebihi batas waktu (${timeoutMs} ms).`,
        0
      );
    }
    if (isAbortError(error)) {
      // Pembatalan oleh pemanggil: teruskan sinyal kontrol ke pemiliknya.
      throw error;
    }
    return apiFailure('NETWORK_ERROR', 'Tidak dapat terhubung ke server.', 0);
  } finally {
    // Cegah kebocoran timer/listener setelah permintaan selesai.
    clearTimeout(timeoutId);
    if (callerSignal) {
      callerSignal.removeEventListener('abort', onCallerAbort);
    }
  }
}

/**
 * Permintaan ke endpoint terlindungi (Week 5).
 *
 * Menolak lebih awal dengan 401 bila tidak ada sesi/token — tidak mengarang
 * respons server. Bila token ada, header `Authorization: Bearer` disisipkan
 * oleh `buildHeaders` dan permintaan diteruskan ke `requestJson`.
 */
export async function requestProtectedJson(
  options: HttpRequestOptions
): Promise<ApiResult<unknown>> {
  const session = await loadSession();
  if (!session?.token) {
    return apiFailure(
      'UNAUTHORIZED',
      'Token tidak tersedia. Login terlebih dahulu.',
      401
    );
  }
  return requestJson(options);
}
