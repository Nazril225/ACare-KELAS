/**
 * Service Modul 3 — Direktori Teknisi dari DummyJSON Users.
 *
 * Implementasi ini sengaja terpisah dari `acareService` dan TIDAK mengaktifkan
 * adapter HTTP ACare yang masih berupa stub. Semua request hanya menuju
 * endpoint publik DummyJSON melalui HTTPS.
 *
 * Konsep Modul 3 yang diterapkan:
 *  - Custom async function: `fetchTechnicians` / `fetchTechnicianById`.
 *  - Pre-built async function: `fetch()` (Web API) dan `Response.json()`.
 *  - Promise `resolve` & `reject` eksplisit: `withTimeout()`.
 *  - Rantai `.then()`: `fetchTechniciansWithThen()`.
 *  - Interface response & objek hasil pemetaan: lihat
 *    `src/types/technician-directory.ts`.
 */

import {
  DirectoryTechnician,
  DummyJsonUser,
  DummyJsonUsersResponse,
} from '@/types/technician-directory';

/** Basis URL HTTPS DummyJSON (bukan HTTP). */
export const DUMMYJSON_BASE_URL = 'https://dummyjson.com';

/** Jumlah data per permintaan agar daftar tetap ringan. */
export const DIRECTORY_PAGE_SIZE = 12;

/** Batas waktu request (ms) sebelum Promise di-reject. */
export const DIRECTORY_TIMEOUT_MS = 12_000;

/**
 * Field yang diminta ke DummyJSON. `select` memperkecil payload dan membuat
 * bentuk response lebih mudah dipetakan ke Interface.
 */
const SELECT_FIELDS = [
  'id',
  'firstName',
  'lastName',
  'age',
  'gender',
  'email',
  'phone',
  'username',
  'image',
  'address',
  'company',
].join(',');

/** Error yang dapat ditampilkan ke UI dengan pesan yang ramah. */
export class DirectoryApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'DirectoryApiError';
    this.status = status;
  }
}

/**
 * Membungkus operasi async dengan timeout menggunakan Promise constructor.
 * Di sinilah `resolve()` dan `reject()` dipakai secara eksplisit.
 */
function withTimeout<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const controller = new AbortController();
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      controller.abort();
      reject(
        new DirectoryApiError(
          'Permintaan ke DummyJSON melebihi batas waktu. Periksa koneksi internet lalu coba lagi.'
        )
      );
    }, timeoutMs);

    operation(controller.signal).then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

/** Membangun URL `/users` atau `/users/search` dengan query yang aman. */
function buildUsersUrl(query: string, skip: number, limit: number): string {
  const trimmedQuery = query.trim();
  const baseUrl = trimmedQuery
    ? `${DUMMYJSON_BASE_URL}/users/search`
    : `${DUMMYJSON_BASE_URL}/users`;

  const params = [
    `limit=${limit}`,
    `skip=${skip}`,
    `select=${encodeURIComponent(SELECT_FIELDS)}`,
  ];
  if (trimmedQuery) {
    params.push(`q=${encodeURIComponent(trimmedQuery)}`);
  }

  return `${baseUrl}?${params.join('&')}`;
}

/** Type guard sederhana untuk memvalidasi objek user sebelum dipetakan. */
function isDummyJsonUser(value: unknown): value is DummyJsonUser {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<DummyJsonUser>;
  return (
    typeof candidate.id === 'number' &&
    typeof candidate.firstName === 'string' &&
    typeof candidate.lastName === 'string' &&
    typeof candidate.email === 'string'
  );
}

/**
 * Memetakan satu user DummyJSON ke `DirectoryTechnician`.
 * Field yang tidak tersedia diberi fallback agar UI tidak menampilkan
 * "undefined".
 */
export function mapDummyJsonUser(user: DummyJsonUser): DirectoryTechnician {
  const fullName = `${user.firstName} ${user.lastName}`.trim();

  return {
    id: String(user.id),
    name: fullName || user.username || `User ${user.id}`,
    email: user.email,
    phone: user.phone || '-',
    city: user.address?.city || '-',
    country: user.address?.country || '-',
    company: user.company?.name || '-',
    jobTitle: user.company?.title || user.company?.department || '-',
    image: user.image || '',
    source: 'DummyJSON Users',
  };
}

/** Memvalidasi payload dan mengambil array `users`. */
function parseUsersPayload(payload: unknown): DummyJsonUser[] {
  if (typeof payload !== 'object' || payload === null) {
    throw new DirectoryApiError('Format respons DummyJSON tidak dikenali.');
  }

  const users = (payload as Partial<DummyJsonUsersResponse>).users;
  if (!Array.isArray(users)) {
    throw new DirectoryApiError('Respons DummyJSON tidak memiliki array "users".');
  }

  return users.filter(isDummyJsonUser);
}

/** Mengubah status HTTP menjadi pesan yang dapat ditampilkan. */
function toHttpError(status: number): DirectoryApiError {
  if (status === 404) {
    return new DirectoryApiError('Data teknisi demo tidak ditemukan (HTTP 404).', status);
  }
  if (status >= 500) {
    return new DirectoryApiError(
      `Server DummyJSON sedang bermasalah (HTTP ${status}). Coba lagi nanti.`,
      status
    );
  }
  return new DirectoryApiError(`Permintaan DummyJSON gagal (HTTP ${status}).`, status);
}

/**
 * CUSTOM ASYNC FUNCTION (async/await) — mengambil daftar user dari DummyJSON.
 *
 * @param query Kata kunci nama. Kosong berarti daftar user pertama.
 * @param skip  Offset data (untuk memuat halaman berikutnya).
 * @param limit Jumlah data per halaman.
 */
export async function fetchTechnicians(
  query = '',
  skip = 0,
  limit = DIRECTORY_PAGE_SIZE
): Promise<DirectoryTechnician[]> {
  const url = buildUsersUrl(query, skip, limit);

  // `fetch` adalah pre-built async function dari Web API.
  const response = await withTimeout(
    (signal) =>
      fetch(url, {
        signal,
        headers: { Accept: 'application/json' },
      }),
    DIRECTORY_TIMEOUT_MS
  );

  if (!response.ok) {
    throw toHttpError(response.status);
  }

  const payload: unknown = await response.json();
  return parseUsersPayload(payload).map(mapDummyJsonUser);
}

/**
 * Varian `.then()` — membuktikan penggunaan method Promise `.then()`.
 * Dipakai oleh tombol "Muat dengan .then()" di halaman Direktori Teknisi.
 */
export function fetchTechniciansWithThen(
  query = '',
  skip = 0,
  limit = DIRECTORY_PAGE_SIZE
): Promise<DirectoryTechnician[]> {
  const url = buildUsersUrl(query, skip, limit);

  return withTimeout(
    (signal) =>
      fetch(url, {
        signal,
        headers: { Accept: 'application/json' },
      }),
    DIRECTORY_TIMEOUT_MS
  )
    .then((response) => {
      if (!response.ok) {
        throw toHttpError(response.status);
      }
      return response.json() as Promise<unknown>;
    })
    .then((payload) => parseUsersPayload(payload).map(mapDummyJsonUser));
}

/** Mengambil satu user DummyJSON untuk halaman detail (dynamic route). */
export async function fetchTechnicianById(id: string): Promise<DirectoryTechnician> {
  if (!/^\d+$/.test(id)) {
    throw new DirectoryApiError('ID teknisi demo harus berupa angka.');
  }

  const url = `${DUMMYJSON_BASE_URL}/users/${id}?select=${encodeURIComponent(
    SELECT_FIELDS
  )}`;

  const response = await withTimeout(
    (signal) =>
      fetch(url, {
        signal,
        headers: { Accept: 'application/json' },
      }),
    DIRECTORY_TIMEOUT_MS
  );

  if (!response.ok) {
    throw toHttpError(response.status);
  }

  const payload: unknown = await response.json();
  if (!isDummyJsonUser(payload)) {
    throw new DirectoryApiError('Detail user DummyJSON tidak valid.');
  }

  return mapDummyJsonUser(payload);
}

/** Mengubah error tak dikenal menjadi pesan yang aman untuk UI. */
export function getDirectoryErrorMessage(error: unknown): string {
  if (error instanceof DirectoryApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return 'Terjadi kesalahan tak terduga saat mengambil data DummyJSON.';
}
