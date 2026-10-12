/**
 * Konfigurasi mode layanan ACare (Fase 6.1 — pemilihan transport eksplisit).
 *
 * Mode menentukan transport service ACare:
 *  - `'mock'` (DEFAULT) → `ACareService` memakai mock API in-process.
 *  - `'http'`           → `ACareService` memakai adapter HTTP. Adapter BELUM
 *                         tersedia (lihat `createHttpACareService` di
 *                         `acare-service.ts`) — stub mengembalikan kegagalan
 *                         yang jelas, bukan fallback diam-diam ke mock.
 *
 * Aturan keamanan aktivasi:
 *  - HTTP TIDAK pernah aktif hanya karena `EXPO_PUBLIC_API_URL` terisi.
 *  - Aktivasi HTTP butuh mode eksplisit `'http'` (dan, kelak, adapter nyata).
 *  - Nilai selain `'mock'` / `'http'` diperlakukan sebagai `'mock'`.
 *
 * Catatan: variabel `EXPO_PUBLIC_*` ter-inline plaintext ke bundle — JANGAN
 * pernah menaruh secret, token, atau password di sini.
 */

export type ServiceMode = 'mock' | 'http';

function readMode(): ServiceMode {
  const raw = process.env.EXPO_PUBLIC_SERVICE_MODE;
  return raw === 'http' ? 'http' : 'mock';
}

/** Mode layanan aktif (selalu `'mock'` atau `'http'`). */
export const SERVICE_MODE: ServiceMode = readMode();

/** Apakah service memakai mock API in-process (default). */
export function isMockMode(): boolean {
  return SERVICE_MODE === 'mock';
}

/** Apakah service memakai adapter HTTP (butuh mode eksplisit + base URL). */
export function isHttpMode(): boolean {
  return SERVICE_MODE === 'http';
}