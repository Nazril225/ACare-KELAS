/**
 * Konfigurasi fondasi HTTP ACare (Fase 6.0).
 *
 * Fase ini HANYA menyiapkan fondasi: tidak ada endpoint, adapter data ACare,
 * maupun aktivasi HTTP otomatis. Mock tetap menjadi implementasi default.
 *
 * Base URL bersifat OPSIONAL selama backend belum tersedia. Nilai dibaca dari
 * `EXPO_PUBLIC_API_URL` dengan akses statis (dot-notation) — syarat agar Expo
 * meng-inline variabel ini ke bundle (lihat docs Expo: Environment variables).
 *
 * PENTING: variabel `EXPO_PUBLIC_*` ter-inline plaintext ke bundle. JANGAN
 * menaruh secret, token, atau password di sini.
 */

/** Base URL REST API. `undefined` bila variabel belum diset. */
export const API_BASE_URL: string | undefined = process.env.EXPO_PUBLIC_API_URL;

/** Timeout default permintaan HTTP (milidetik). Dapat di-override per-panggilan. */
export const DEFAULT_HTTP_TIMEOUT_MS = 15_000;

/** Apakah base URL sudah dikonfigurasi (ada dan tidak kosong). */
export function isHttpConfigured(): boolean {
  return typeof API_BASE_URL === 'string' && API_BASE_URL.trim().length > 0;
}
