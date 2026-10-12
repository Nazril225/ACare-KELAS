/**
 * Tipe dasar untuk lapisan service ACare.
 *
 * Bentuk ini meniru respons HTTP (status + ok/failure) agar konsep
 * request/response dan penanganan status sukses/gagal dapat dipraktikkan
 * meski tanpa server HTTP nyata. Fase 1 memakai mock in-process.
 */

/**
 * Kode kesalahan yang mungkin dikembalikan lapisan service.
 *
 * `NETWORK_ERROR` dan `TIMEOUT` merepresentasikan kegagalan yang TIDAK
 * menghasilkan respons HTTP (lihat konvensi `status: 0` pada `ApiFailure`).
 */
export type ApiErrorCode =
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'CONFLICT'
  | 'UNAUTHORIZED'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'SERVER_ERROR';

/** Detail kesalahan terstruktur pada respons gagal. */
export interface ApiError {
  code: ApiErrorCode;
  message: string;
}

/** Respons sukses dengan data bertipe T dan status HTTP. */
export interface ApiSuccess<T> {
  ok: true;
  status: number;
  data: T;
}

/**
 * Respons gagal dengan detail kesalahan dan status HTTP.
 *
 * Konvensi `status`:
 *  - `> 0` → kode status HTTP respons yang diterima.
 *  - `0`   → TIDAK ada respons HTTP (network error, timeout, atau base URL
 *           belum dikonfigurasi). Lihat `NETWORK_ERROR` / `TIMEOUT`.
 */
export interface ApiFailure {
  ok: false;
  status: number;
  error: ApiError;
}

/** Hasil operasi service: sukses atau gagal. */
export type ApiResult<T> = ApiSuccess<T> | ApiFailure;

/** Buat respons sukses. */
export function apiSuccess<T>(data: T, status = 200): ApiSuccess<T> {
  return { ok: true, status, data };
}

/** Buat respons gagal. */
export function apiFailure(
  code: ApiErrorCode,
  message: string,
  status: number
): ApiFailure {
  return { ok: false, status, error: { code, message } };
}
