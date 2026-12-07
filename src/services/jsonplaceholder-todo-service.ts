/**
 * Service Modul 9 — Todo List Async dari JSONPlaceholder.
 *
 * Service ini sengaja terpisah dari konfigurasi API ACare dan tidak memakai
 * `http-client.ts`. Semua request hanya menuju endpoint publik JSONPlaceholder
 * melalui HTTPS.
 *
 * Catatan penting:
 *  - JSONPlaceholder adalah API simulasi. POST/PATCH memberi respons contoh,
 *    tetapi tidak menyimpan perubahan secara permanen.
 *  - `fetchTodos` mengembalikan item dengan `source: 'server'`.
 *  - `createTodo` mengembalikan item dengan `source: 'local'` karena hasil POST
 *    hanya berlaku selama sesi aplikasi.
 *  - `patchTodoCompleted` hanya untuk item yang benar-benar berasal dari server.
 */

/** Basis URL HTTPS JSONPlaceholder (bukan konfigurasi API ACare). */
export const JSONPLACEHOLDER_BASE_URL = 'https://jsonplaceholder.typicode.com';

/** Jumlah Todo yang diminta agar daftar demo tetap ringkas. */
export const TODO_LIST_LIMIT = 10;

/** Batas waktu request sebelum dianggap timeout (milidetik). */
export const TODO_TIMEOUT_MS = 12_000;

/** Bentuk item Todo yang dikembalikan JSONPlaceholder. */
export interface TodoApiItem {
  userId: number;
  id: number;
  title: string;
  completed: boolean;
}

/** Bentuk item Todo yang dipakai layar praktikum. */
export interface TodoItem {
  id: number;
  title: string;
  completed: boolean;
  source: 'server' | 'local';
}

/** Kategori kegagalan agar pesan ke pengguna tidak tertukar. */
export type TodoErrorKind =
  | 'validation'
  | 'timeout'
  | 'network'
  | 'http'
  | 'invalid-response';

/** Error yang dapat ditampilkan dengan pesan ramah ke pengguna. */
export class TodoApiError extends Error {
  readonly kind: TodoErrorKind;
  readonly status?: number;

  constructor(message: string, kind: TodoErrorKind, status?: number) {
    super(message);
    this.name = 'TodoApiError';
    this.kind = kind;
    this.status = status;
  }
}

/** Error khusus pembatalan request (mis. saat layar di-unmount). */
function createAbortError(): Error {
  const error = new Error('Permintaan dibatalkan.');
  error.name = 'AbortError';
  return error;
}

/** Type guard untuk satu item JSONPlaceholder. */
function isTodoApiItem(value: unknown): value is TodoApiItem {
  if (typeof value !== 'object' || value === null) return false;

  const candidate = value as Partial<TodoApiItem>;
  return (
    typeof candidate.userId === 'number' &&
    typeof candidate.id === 'number' &&
    typeof candidate.title === 'string' &&
    typeof candidate.completed === 'boolean'
  );
}

/** Validasi payload satu Todo; melempar error respons tidak valid. */
function parseTodoPayload(payload: unknown): TodoApiItem {
  if (!isTodoApiItem(payload)) {
    throw new TodoApiError(
      'Respons Todo dari JSONPlaceholder tidak valid.',
      'invalid-response'
    );
  }

  return payload;
}

/** Ubah status HTTP non-success menjadi pesan yang dapat ditampilkan. */
function toHttpError(status: number): TodoApiError {
  if (status === 404) {
    return new TodoApiError('Todo tidak ditemukan di server (HTTP 404).', 'http', status);
  }

  if (status >= 500) {
    return new TodoApiError(
      `Server JSONPlaceholder sedang bermasalah (HTTP ${status}). Coba lagi nanti.`,
      'http',
      status
    );
  }

  return new TodoApiError(
    `Permintaan JSONPlaceholder gagal (HTTP ${status}).`,
    'http',
    status
  );
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  signal?: AbortSignal;
}

/**
 * Pembungkus `fetch` untuk JSONPlaceholder dengan timeout dan dukungan
 * pembatalan dari pemanggil. Error dibedakan menjadi timeout, network, HTTP,
 * dan respons tidak valid.
 */
async function requestJson(
  path: string,
  options: RequestOptions = {}
): Promise<unknown> {
  const controller = new AbortController();
  const externalSignal = options.signal;
  let timedOut = false;

  const handleExternalAbort = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', handleExternalAbort);
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TODO_TIMEOUT_MS);

  try {
    const response = await fetch(`${JSONPLACEHOLDER_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(options.body !== undefined
          ? { 'Content-Type': 'application/json' }
          : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw toHttpError(response.status);
    }

    try {
      return (await response.json()) as unknown;
    } catch {
      if (externalSignal?.aborted) {
        throw createAbortError();
      }

      throw new TodoApiError(
        'Respons JSONPlaceholder bukan JSON yang valid.',
        'invalid-response'
      );
    }
  } catch (error) {
    if (error instanceof TodoApiError) {
      throw error;
    }

    if (externalSignal?.aborted) {
      throw createAbortError();
    }

    if (timedOut) {
      throw new TodoApiError(
        'Permintaan ke JSONPlaceholder melebihi batas waktu. Periksa koneksi lalu coba lagi.',
        'timeout'
      );
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw createAbortError();
    }

    throw new TodoApiError(
      'Tidak dapat terhubung ke JSONPlaceholder. Periksa koneksi internet.',
      'network'
    );
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', handleExternalAbort);
  }
}

/**
 * GET 10 Todo dari JSONPlaceholder.
 *
 * @param signal Sinyal pembatalan dari layar (dipakai saat unmount).
 */
export async function fetchTodos(signal?: AbortSignal): Promise<TodoItem[]> {
  const payload = await requestJson(`/todos?_limit=${TODO_LIST_LIMIT}`, { signal });

  if (!Array.isArray(payload)) {
    throw new TodoApiError(
      'Respons daftar Todo dari JSONPlaceholder tidak valid.',
      'invalid-response'
    );
  }

  const items: unknown[] = payload;
  const todos: TodoItem[] = [];

  for (const item of items) {
    if (!isTodoApiItem(item)) {
      throw new TodoApiError(
        'Salah satu item Todo dari JSONPlaceholder tidak valid.',
        'invalid-response'
      );
    }

    todos.push({
      id: item.id,
      title: item.title,
      completed: item.completed,
      source: 'server',
    });
  }

  return todos;
}

/**
 * POST Todo baru ke JSONPlaceholder.
 *
 * Hasil diberi `source: 'local'` karena API simulasi tidak menyimpan data.
 * Layar akan memberi ID lokal yang unik agar tidak bertabrakan dengan ID server.
 */
export async function createTodo(
  title: string,
  signal?: AbortSignal
): Promise<TodoItem> {
  const trimmedTitle = title.trim();

  if (!trimmedTitle) {
    throw new TodoApiError('Judul todo tidak boleh kosong.', 'validation');
  }

  const payload = await requestJson('/todos', {
    method: 'POST',
    body: {
      title: trimmedTitle,
      completed: false,
      userId: 1,
    },
    signal,
  });

  const item = parseTodoPayload(payload);

  return {
    id: item.id,
    title: item.title,
    completed: item.completed,
    source: 'local',
  };
}

/**
 * PATCH status Todo yang berasal dari server.
 *
 * Hanya dipanggil untuk item `source: 'server'`. Item lokal hasil POST tidak
 * boleh dikirim ke endpoint ini karena ID-nya bukan ID dataset server.
 */
export async function patchTodoCompleted(
  id: number,
  completed: boolean,
  signal?: AbortSignal
): Promise<TodoItem> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new TodoApiError(
      'ID Todo server tidak valid untuk PATCH.',
      'validation'
    );
  }

  const payload = await requestJson(`/todos/${id}`, {
    method: 'PATCH',
    body: { completed },
    signal,
  });

  const item = parseTodoPayload(payload);

  if (item.id !== id) {
    throw new TodoApiError(
      'Respons PATCH JSONPlaceholder tidak sesuai dengan Todo yang diminta.',
      'invalid-response'
    );
  }

  return {
    id: item.id,
    title: item.title,
    completed: item.completed,
    source: 'server',
  };
}

/** Ubah error tak dikenal menjadi pesan yang aman untuk UI. */
export function getTodoErrorMessage(error: unknown): string {
  if (error instanceof TodoApiError) {
    return error.message;
  }

  if (error instanceof Error && error.name === 'AbortError') {
    return 'Permintaan dibatalkan.';
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Terjadi kesalahan tak terduga saat memproses Todo.';
}
