/**
 * ACareContext — State management lokal reaktif untuk aplikasi ACare.
 *
 * Fase 2: operasi tulis (create / update status / assign teknisi / cancel)
 * dijalankan melalui `acareService` (mock in-process), lalu `orders` dan
 * `technicians` disinkronkan kembali lewat refetch pasca-mutasi.
 *
 * Menjaga:
 *  - Peran & profil pengguna aktif (customer / admin / technician)
 *  - Daftar pesanan & teknisi (hasil sinkron dengan mock service)
 *  - Aturan status order, pembayaran, catatan, dan status teknisi — aturan ini
 *    ditangani di lapisan service agar tetap konsisten.
 *
 * Ketahanan:
 *  - State di-seed dari konstanta awal sehingga layar tidak kosong sebelum
 *    refetch pertama selesai.
 *  - Respons async yang sudah kedaluwarsa (mutasi/refetch lebih baru sudah
 *    dimulai) diabaikan.
 *  - Mutasi sukses tetap sukses meski refetch setelahnya gagal.
 *  - Refetch yang gagal tidak menimpa/menghilangkan data terbaru.
 *  - Error mutasi tidak ditelan diam-diam; dilaporkan lewat `lastError`.
 *  - Kegagalan refetch dilaporkan terpisah lewat `syncError` (tidak menimpa
 *    `lastError` dan tidak membalikkan mutasi yang sudah sukses).
 */

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  INITIAL_CUSTOMERS,
  INITIAL_ORDERS,
  SERVICES_DATA,
  TECHNICIANS_DATA,
} from '@/constants/acare-data';
import { acareService } from '@/services/acare-service';
import { ApiErrorCode, ApiResult, apiFailure } from '@/services/api-types';
import {
  BookingFormData,
  CustomerUser,
  Order,
  OrderStatus,
  ServiceItem,
  Technician,
  UserRole,
} from '@/types/acare';
import { reconcileOrders, upsertOrder } from './acare-sync';

// ─── Tipe Konteks ─────────────────────────────────────────────────────────────

interface ACareStats {
  /** Jumlah total seluruh pesanan. */
  total: number;
  /** Pesanan dengan status "Menunggu Konfirmasi". */
  pending: number;
  /** Pesanan dengan status "Dikonfirmasi". */
  confirmed: number;
  /**
   * Pesanan yang sedang aktif dikerjakan di lapangan:
   * "Teknisi Menuju Lokasi" + "Sedang Dikerjakan".
   */
  inProgress: number;
  /** Pesanan dengan status "Selesai". */
  completed: number;
  /** Pesanan dengan status "Dibatalkan". */
  cancelled: number;
  /** Total pendapatan dari pesanan berstatus "Selesai" (Rupiah). */
  revenue: number;
}

/**
 * Error operasi yang dapat ditampilkan UI tanpa mengubah call-site.
 * `source` membedakan kegagalan mutasi dari kegagalan refetch pasca-mutasi.
 */
export interface ACareError {
  /** `mutation` = operasi tulis gagal; `sync` = refetch pasca-mutasi gagal. */
  source: 'mutation' | 'sync';
  /** Kode kesalahan dari lapisan service (kosong untuk error tak terduga). */
  code?: ApiErrorCode;
  /** Pesan yang dapat ditampilkan ke pengguna. */
  message: string;
}

interface ACareContextType {
  // ── Peran & Profil ──────────────────────────────────────────────────────────
  /**
   * Peran pengguna yang aktif saat ini.
   * `null` berarti belum memilih peran (layar pemilihan peran ditampilkan).
   */
  role: UserRole | null;
  /**
   * Ubah peran aktif (customer ↔ admin ↔ technician).
   * Kirim `null` untuk kembali ke layar pemilihan peran.
   */
  setRole: (role: UserRole | null) => void;
  /** Profil pelanggan yang sedang "login" (dapat diganti untuk demo). */
  currentUser: CustomerUser;
  /** Ganti profil pelanggan aktif. */
  setCurrentUser: (user: CustomerUser) => void;
  /**
   * Teknisi yang sedang "login" pada peran technician.
   * `null` berarti belum ada identitas teknisi terpilih; peran technician
   * hanya boleh diaktifkan setelah teknisi dipilih.
   */
  currentTechnician: Technician | null;
  /** Tetapkan identitas teknisi aktif (dipakai sebelum masuk peran technician). */
  setCurrentTechnician: (technician: Technician | null) => void;

  // ── Data Master (read-only dari luar context) ───────────────────────────────
  /** Daftar lengkap layanan AC yang tersedia. */
  services: ServiceItem[];
  /** Daftar teknisi ACare (hasil sinkron dengan service). */
  technicians: Technician[];
  /** Daftar semua pelanggan terdaftar. */
  customers: CustomerUser[];

  // ── Pesanan ─────────────────────────────────────────────────────────────────
  /** Seluruh daftar pesanan (semua pelanggan, semua status). */
  orders: Order[];
  /**
   * Pesanan milik `currentUser` yang masih aktif
   * (status bukan "Selesai" dan bukan "Dibatalkan").
   */
  activeCustomerOrders: Order[];
  /**
   * Pesanan milik `currentUser` yang sudah selesai atau dibatalkan
   * (untuk halaman Riwayat Servis).
   */
  historyCustomerOrders: Order[];

  // ── Aksi Pesanan ─────────────────────────────────────────────────────────────
  /**
   * Buat pesanan baru lewat service.
   * Menetapkan status "Menunggu Konfirmasi"; harga = harga satuan × jumlah unit.
   * @returns Promise objek Order yang baru dibuat.
   * @throws Error jika service mengembalikan kegagalan.
   */
  createOrder: (data: BookingFormData) => Promise<Order>;
  /**
   * Perbarui status pesanan (oleh admin/teknisi).
   * Jika status baru adalah "Selesai", paymentStatus otomatis berubah ke "Lunas".
   * Kompatibel dengan call-site lama (fire-and-forget); kegagalan dilaporkan
   * melalui `lastError`, bukan ditelan diam-diam.
   * @param orderId  ID pesanan yang diperbarui.
   * @param status   Status baru.
   * @param notes    Catatan opsional dari teknisi.
   */
  updateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    notes?: string
  ) => Promise<ApiResult<Order>>;
  /**
   * Tugaskan teknisi ke pesanan.
   * Jika pesanan masih "Menunggu Konfirmasi", otomatis berubah ke "Dikonfirmasi".
   * Status teknisi yang ditugaskan berubah menjadi "Bertugas".
   * Mengembalikan hasil mutasi; call-site lama yang mengabaikan nilai kembali
   * tetap kompatibel.
   * @param orderId      ID pesanan.
   * @param technicianId ID teknisi yang ditugaskan.
   */
  assignTechnician: (
    orderId: string,
    technicianId: string
  ) => Promise<ApiResult<Order>>;
  /**
   * Batalkan pesanan (oleh pelanggan atau admin).
   * Mengembalikan hasil mutasi; call-site lama yang mengabaikan nilai kembali
   * tetap kompatibel.
   * @param orderId  ID pesanan yang dibatalkan.
   * @param reason   Alasan pembatalan (opsional, disimpan di technicianNotes).
   */
  cancelOrder: (orderId: string, reason?: string) => Promise<ApiResult<Order>>;
  /**
   * Cari satu pesanan berdasarkan ID-nya.
   * @returns Objek Order jika ditemukan, undefined jika tidak.
   */
  getOrderById: (orderId: string) => Order | undefined;

  // ── Pelaporan Error ─────────────────────────────────────────────────────────
  /**
   * Error terakhir dari **mutasi** (operasi tulis); `null` jika tidak ada.
   * Dipisah dari `syncError` agar kegagalan refetch tidak tertukar.
   */
  lastError: ACareError | null;
  /** Bersihkan `lastError` (mis. setelah pesan ditampilkan/ditutup). */
  clearLastError: () => void;
  /**
   * Error terakhir dari **sinkronisasi/refetch**; `null` jika tidak ada.
   * Ditampilkan sebagai peringatan non-blokir dan dapat ditutup manual.
   */
  syncError: ACareError | null;
  /** Bersihkan `syncError` (mis. setelah banner peringatan ditutup). */
  clearSyncError: () => void;

  // ── Statistik Admin ──────────────────────────────────────────────────────────
  /** Statistik ringkasan untuk dashboard admin. */
  stats: ACareStats;
}

// ─── Pembuatan Context ────────────────────────────────────────────────────────

const ACareContext = createContext<ACareContextType | undefined>(undefined);

// ─── Helper: Normalisasi Pesan Error ─────────────────────────────────────────

function toErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error) return error;
  return 'Terjadi kesalahan tak terduga.';
}

// ─── Provider ─────────────────────────────────────────────────────────────────

interface ACareProviderProps {
  children: ReactNode;
}

export function ACareProvider({ children }: ACareProviderProps) {
  // Peran aktif (null = belum memilih, layar pemilihan peran tampil)
  const [role, setRole] = useState<UserRole | null>(null);

  // Profil pelanggan aktif (default: pelanggan pertama)
  const [currentUser, setCurrentUser] = useState<CustomerUser>(
    INITIAL_CUSTOMERS[0]
  );

  // Identitas teknisi aktif (default: belum dipilih → null)
  const [currentTechnician, setCurrentTechnician] = useState<Technician | null>(
    null
  );

  // Pesanan & teknisi: seed awal langsung tampil, lalu direkonsiliasi service.
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [technicians, setTechnicians] = useState<Technician[]>(TECHNICIANS_DATA);

  // Pelaporan error non-silent untuk UI (tanpa mengubah call-site).
  const [lastError, setLastError] = useState<ACareError | null>(null);
  const clearLastError = useCallback(() => setLastError(null), []);
  // Kanal terpisah: kegagalan refetch tidak boleh menimpa/menutupi error mutasi.
  const [syncError, setSyncError] = useState<ACareError | null>(null);
  const clearSyncError = useCallback(() => setSyncError(null), []);

  // Guard respons async: nomor urut sinkronisasi + status mount.
  const syncSeqRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ── Refetch: sinkronkan orders & technicians dari service ─────────────────
  const refreshFromService = useCallback(async () => {
    const seq = syncSeqRef.current + 1;
    syncSeqRef.current = seq;

    let ordersResult: ApiResult<Order[]>;
    let techniciansResult: ApiResult<Technician[]>;
    try {
      [ordersResult, techniciansResult] = await Promise.all([
        acareService.getOrders(),
        acareService.getTechnicians(),
      ]);
    } catch (error) {
      // Jangan biarkan rejection menjadi unhandled promise.
      if (mountedRef.current && seq === syncSeqRef.current) {
        setSyncError({ source: 'sync', message: toErrorMessage(error) });
      }
      return;
    }

    // Abaikan respons basi: mutasi/refetch yang lebih baru sudah dimulai.
    if (!mountedRef.current || seq !== syncSeqRef.current) return;

    let pendingSyncError: ACareError | null = null;

    if (ordersResult.ok) {
      setOrders(reconcileOrders(ordersResult.data));
    } else {
      // Refetch gagal: pertahankan data terbaru, jangan menimpa/menghapusnya.
      pendingSyncError = {
        source: 'sync',
        code: ordersResult.error.code,
        message: ordersResult.error.message,
      };
    }

    if (techniciansResult.ok) {
      setTechnicians(techniciansResult.data);
    } else if (!pendingSyncError) {
      pendingSyncError = {
        source: 'sync',
        code: techniciansResult.error.code,
        message: techniciansResult.error.message,
      };
    }

    // Sinkronisasi berikutnya yang sukses (null) membersihkan peringatan lama.
    setSyncError(pendingSyncError);
  }, []);

  // Sinkronisasi awal: seed sudah tampil, refetch menyelaraskan dengan server.
  useEffect(() => {
    void refreshFromService();
  }, [refreshFromService]);

  // ── Aksi: Buat Pesanan Baru (Promise) ─────────────────────────────────────
  const createOrder = useCallback(
    async (data: BookingFormData): Promise<Order> => {
      let result: ApiResult<Order>;
      try {
        result = await acareService.createOrder({
          ...data,
          customerId: currentUser.id,
        });
      } catch (error) {
        // Error ditangani lokal oleh pemanggil (booking); tidak ditulis ke kanal
        // global agar tidak bocor ke layar lain saat meninggalkan booking.
        throw new Error(toErrorMessage(error));
      }

      if (!result.ok) {
        throw new Error(result.error.message);
      }

      // Terapkan hasil sukses secara langsung agar data terbaru tidak hilang.
      if (mountedRef.current) {
        setOrders((prev) => upsertOrder(prev, result.data));
      }

      // Refetch bersifat best-effort: kegagalannya tidak menggagalkan mutasi.
      void refreshFromService();
      return result.data;
    },
    [currentUser.id, refreshFromService]
  );

  // ── Helper: Jalankan Mutasi & Kembalikan Hasilnya ─────────────────────────
  const runOrderMutation = useCallback(
    async (operation: () => Promise<ApiResult<Order>>): Promise<ApiResult<Order>> => {
      let result: ApiResult<Order>;
      try {
        result = await operation();
      } catch (error) {
        const message = toErrorMessage(error);
        if (mountedRef.current) {
          setLastError({ source: 'mutation', message });
        }
        return apiFailure('SERVER_ERROR', message, 500);
      }

      if (!result.ok) {
        // Jangan telan error: laporkan agar UI dapat menampilkannya.
        if (mountedRef.current) {
          setLastError({
            source: 'mutation',
            code: result.error.code,
            message: result.error.message,
          });
        }
        return result;
      }

      if (mountedRef.current) {
        setOrders((prev) => upsertOrder(prev, result.data));
        setLastError(null);
      }

      // Mutasi sukses tetap sukses; refetch hanya menyelaraskan sisa data.
      void refreshFromService();
      return result;
    },
    [refreshFromService]
  );

  // ── Aksi: Perbarui Status Pesanan ─────────────────────────────────────────
  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus, notes?: string) =>
      runOrderMutation(() =>
        acareService.updateOrderStatus(orderId, status, notes)
      ),
    [runOrderMutation]
  );

  // ── Aksi: Tugaskan Teknisi ────────────────────────────────────────────────
  const assignTechnician = useCallback(
    (orderId: string, technicianId: string) =>
      runOrderMutation(() =>
        acareService.assignTechnician(orderId, technicianId)
      ),
    [runOrderMutation]
  );

  // ── Aksi: Batalkan Pesanan ────────────────────────────────────────────────
  const cancelOrder = useCallback(
    (orderId: string, reason?: string) =>
      runOrderMutation(() => acareService.cancelOrder(orderId, reason)),
    [runOrderMutation]
  );

  // ── Query: Cari Pesanan by ID ─────────────────────────────────────────────
  const getOrderById = useCallback(
    (orderId: string): Order | undefined => {
      return orders.find((o) => o.id === orderId);
    },
    [orders]
  );

  // ── Derived: Pesanan aktif & riwayat untuk currentUser ───────────────────

  const activeCustomerOrders = useMemo<Order[]>(
    () =>
      orders.filter(
        (o) =>
          o.customerId === currentUser.id &&
          o.status !== 'Selesai' &&
          o.status !== 'Dibatalkan'
      ),
    [orders, currentUser.id]
  );

  const historyCustomerOrders = useMemo<Order[]>(
    () =>
      orders.filter(
        (o) =>
          o.customerId === currentUser.id &&
          (o.status === 'Selesai' || o.status === 'Dibatalkan')
      ),
    [orders, currentUser.id]
  );

  // ── Derived: Statistik Admin ──────────────────────────────────────────────

  const stats = useMemo<ACareStats>(() => {
    const total = orders.length;
    const pending = orders.filter((o) => o.status === 'Menunggu Konfirmasi').length;
    const confirmed = orders.filter((o) => o.status === 'Dikonfirmasi').length;
    const inProgress = orders.filter(
      (o) =>
        o.status === 'Teknisi Menuju Lokasi' ||
        o.status === 'Sedang Dikerjakan'
    ).length;
    const completed = orders.filter((o) => o.status === 'Selesai').length;
    const cancelled = orders.filter((o) => o.status === 'Dibatalkan').length;
    const revenue = orders
      .filter((o) => o.status === 'Selesai')
      .reduce((sum, o) => sum + o.price, 0);
    return { total, pending, confirmed, inProgress, completed, cancelled, revenue };
  }, [orders]);

  // Data master statis (tidak termasuk cakupan operasi Fase 2)
  const services: ServiceItem[] = SERVICES_DATA;
  const customers: CustomerUser[] = INITIAL_CUSTOMERS;

  // ── Nilai Konteks ─────────────────────────────────────────────────────────

  const contextValue = useMemo<ACareContextType>(
    () => ({
      role,
      setRole,
      currentUser,
      setCurrentUser,
      currentTechnician,
      setCurrentTechnician,
      services,
      technicians,
      customers,
      orders,
      activeCustomerOrders,
      historyCustomerOrders,
      createOrder,
      updateOrderStatus,
      assignTechnician,
      cancelOrder,
      getOrderById,
      lastError,
      clearLastError,
      syncError,
      clearSyncError,
      stats,
    }),
    [
      role,
      currentUser,
      currentTechnician,
      services,
      technicians,
      customers,
      orders,
      activeCustomerOrders,
      historyCustomerOrders,
      createOrder,
      updateOrderStatus,
      assignTechnician,
      cancelOrder,
      getOrderById,
      lastError,
      clearLastError,
      syncError,
      clearSyncError,
      stats,
    ]
  );

  return (
    <ACareContext.Provider value={contextValue}>
      {children}
    </ACareContext.Provider>
  );
}

// ─── Hook ──────────────────────────────────────────────────────────────────────

/**
 * Hook untuk mengakses ACareContext di komponen manapun.
 * Harus digunakan di dalam pohon komponen yang dibungkus `<ACareProvider>`.
 *
 * @throws Error jika dipanggil di luar `<ACareProvider>`.
 */
export function useACare(): ACareContextType {
  const context = useContext(ACareContext);
  if (!context) {
    throw new Error(
      'useACare() harus digunakan di dalam <ACareProvider>. ' +
        'Pastikan <ACareProvider> membungkus komponen root aplikasi.'
    );
  }
  return context;
}
