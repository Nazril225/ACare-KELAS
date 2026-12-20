/**
 * ACareContext — State management lokal reaktif untuk aplikasi ACare.
 *
 * Fase 2: operasi tulis (create / update status / assign teknisi / cancel)
 * dijalankan melalui `acareService` (mock in-process), lalu `orders` dan
 * `technicians` disinkronkan kembali lewat refetch pasca-mutasi.
 *
 * Fase 5A: menambahkan lapisan autentikasi LOKAL SIMULASI (bukan keamanan
 * produksi, bukan otorisasi backend):
 *  - `authStatus` / `session` / `sessionRole` dari hasil login lokal.
 *  - `role` = peran EFEKTIF: pratinjau demo "Ganti Peran" (demoViewRole)
 *    menimpa peran sesi demi keperluan tampilan. Fitur demo ini BUKAN login
 *    dan BUKAN kontrol keamanan.
 *  - `currentUser` / `currentTechnician` adalah nilai efektif yang mengikuti
 *    pratinjau demo (identitas demo: pelanggan sesi / cust-1, teknisi tech-1).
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

import AsyncStorage from '@react-native-async-storage/async-storage';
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
import { DEMO_MODE, DEMO_TECHNICIAN_ID } from '@/constants/auth-demo';
import { acareService } from '@/services/acare-service';
import { ApiErrorCode, ApiResult, apiFailure } from '@/services/api-types';
import { authService } from '@/services/auth-service';
import {
  getSimulationMode,
  resetSimulationMode,
  setSimulationMode as applySimulationMode,
  SimulationMode,
} from '@/services/mock/acare-mock-db';
import { saveSession } from '@/services/session-storage';
import {
  AuthCredentials,
  AuthSession,
  AuthStatus,
  RegisterInput,
} from '@/types/auth';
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

/** Hasil login bagi UI (membungkus detail ApiResult agar layar tetap ramping). */
export type LoginResult =
  | { ok: true; message?: undefined; persisted: boolean }
  | { ok: false; message: string; persisted?: undefined };

/** Hasil registrasi bagi UI (tanpa membuat sesi). */
export type RegisterResult =
  | { ok: true; message?: undefined }
  | { ok: false; message: string };

const PROFILE_NAME_STORAGE_KEY = 'acare.profileName';
const SHOW_FULL_NAME_STORAGE_KEY = 'acare.showFullName';

interface ACareContextType {
  // ── Autentikasi (Fase 5A — simulasi lokal, BUKAN keamanan produksi) ────────
  /**
   * Status autentikasi. `loading` = sedang memulihkan sesi tersimpan
   * (SecureStore native / memori web).
   */
  authStatus: AuthStatus;
  /** Sesi aktif; `null` bila belum/belum lagi login. */
  session: AuthSession | null;
  /** Peran dari akun sesi (tidak terpengaruh fitur demo "Ganti Peran"). */
  sessionRole: UserRole | null;
  /**
   * Peran pratinjau demo "Ganti Peran".
   * `null` berarti memakai peran sesi. Fitur ini BUKAN login/otorisasi.
   */
  demoViewRole: UserRole | null;
  /** Fitur demo "Ganti Peran" aktif (nilai konstanta `DEMO_MODE`). */
  demoMode: boolean;
  /** Pratinjau demo aktif (peran tampilan berbeda dari peran sesi). */
  isDemoPreviewing: boolean;
  /**
   * Peran EFEKTIF = demoViewRole (bila ada) atau peran sesi.
   * `null` saat belum terautentikasi. Dipakai guard routing & tampilan.
   */
  role: UserRole | null;
  /**
   * Login dengan kredensial demo (verifikasi lokal simulasi).
   * @returns `{ ok: true }` saat sukses (guard routing otomatis memindahkan
   * layar); `{ ok: false, message }` saat kredensial tidak valid.
   * `persisted` = `false` bila sesi tidak dapat disimpan di storage.
   */
  login: (credentials: AuthCredentials) => Promise<LoginResult>;
  /**
   * Registrasi pelanggan baru (simulasi lokal, in-memory).
   * Role SELALU `customer`. Sukses TIDAK membuat sesi — layar register
   * mengarahkan pengguna kembali ke login. `customers` konteks ikut bertambah
   * agar profil akun baru dapat di-resolve dan tampil di daftar pelanggan.
   */
  register: (input: RegisterInput) => Promise<RegisterResult>;
  /**
   * Logout: hapus sesi tersimpan + reset state autentikasi & pratinjau demo.
   */
  logout: () => Promise<void>;
  /**
   * Setel pratinjau demo "Ganti Peran" — BUKAN login, BUKAN otorisasi.
   * `null` = kembali ke peran sesi. Pratinjau teknisi memakai
   * `DEMO_TECHNICIAN_ID` (keputusan Fase 5A).
   */
  setDemoViewRole: (role: UserRole | null) => void;

  // ── Simulasi jaringan (Week 6) ─────────────────────────────────────────────
  /** Mode simulasi kegagalan jaringan untuk demo. */
  simulationMode: SimulationMode;
  /** Ubah mode simulasi (hanya berpengaruh saat demoMode aktif). */
  setSimulationMode: (mode: SimulationMode) => void;

  // ── Profil Efektif ──────────────────────────────────────────────────────────
  /**
   * Profil pelanggan yang sedang tampil (mengikuti sesi & pratinjau demo).
   * Identitas pratinjau: pelanggan sesi (customer) atau `cust-1`.
   */
  currentUser: CustomerUser;
  /**
   * Teknisi yang tampil pada peran technician (mengikuti sesi & pratinjau).
   * Pratinjau teknisi memakai `tech-1`.
   */
  currentTechnician: Technician | null;
  /** Task 01-02 Week 12: perbarui nama profil (global state) dan simpan persisten. */
  updateProfileName: (name: string) => Promise<void>;
  /** Task 02 Week 12: sapaan memakai nama lengkap (preferensi persisten). */
  showFullName: boolean;
  /** Ubah preferensi sapaan nama lengkap dan simpan ke AsyncStorage. */
  setShowFullName: (value: boolean) => Promise<void>;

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
  /** Sedang melakukan refresh/sinkronisasi data. */
  isRefreshing: boolean;
  /** Waktu terakhir sukses refresh (ISO string) untuk indikator stale. */
  lastSyncAt: string | null;
  /** Refresh data secara manual (dapat dipakai untuk retry). */
  refresh: () => Promise<void>;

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
  // ── Autentikasi (Fase 5A) ──────────────────────────────────────────────────
  const [authStatus, setAuthStatus] = useState<AuthStatus>('loading');
  const [session, setSession] = useState<AuthSession | null>(null);
  // Pratinjau demo "Ganti Peran" (BUKAN login): menimpa peran tampilan.
  const [demoViewRole, setDemoViewRoleState] = useState<UserRole | null>(null);
  // Identitas teknisi pratinjau (keputusan Fase 5A: selalu tech-1).
  const [demoViewTechnicianId, setDemoViewTechnicianId] = useState<string | null>(null);
  const [simulationModeState, setSimulationModeState] = useState<SimulationMode>(getSimulationMode());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);

  // Pulihkan sesi tersimpan saat startup (SecureStore native / memori web).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const restored = await authService.getStoredSession();
      if (cancelled) return;
      setSession(restored);
      setAuthStatus(restored ? 'authenticated' : 'unauthenticated');
      // Pratinjau demo tidak dipersistenkan; selalu reset saat boot.
      setDemoViewRoleState(null);
      setDemoViewTechnicianId(null);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(
    async (credentials: AuthCredentials): Promise<LoginResult> => {
      const result = await authService.login(credentials);
      if (!result.ok) {
        return { ok: false, message: result.error.message };
      }
      setSession(result.data);
      setAuthStatus('authenticated');
      setDemoViewRoleState(null);
      setDemoViewTechnicianId(null);
      // Persistensi web = in-memory (hilang saat refresh) → hanya peringatan.
      const persisted = await saveSession(result.data);
      return { ok: true, persisted };
    },
    []
  );

  const logout = useCallback(async () => {
    await authService.logout();
    setSession(null);
    setAuthStatus('unauthenticated');
    setDemoViewRoleState(null);
    setDemoViewTechnicianId(null);
    resetSimulationMode();
    setSimulationModeState(getSimulationMode());
  }, []);

  const setDemoViewRole = useCallback(
    (nextRole: UserRole | null) => {
      // Pratinjau lintas peran hanya untuk akun admin. Customer/teknisi tetap
      // terkunci pada peran sesinya; `null` (kembali ke peran akun) selalu boleh.
      const ownerRole = session?.role ?? null;
      if (ownerRole !== 'admin' && nextRole !== null && nextRole !== ownerRole) {
        return;
      }
      setDemoViewRoleState(nextRole);
      // Pratinjau teknisi memakai identitas demo tetap (tech-1); juga dipakai
      // saat pengguna terautentikasi sebagai teknisi agar identitas konsisten.
      setDemoViewTechnicianId(nextRole === 'technician' ? DEMO_TECHNICIAN_ID : null);
    },
    [session]
  );

  const setSimulationMode = useCallback((mode: SimulationMode) => {
    applySimulationMode(mode);
    setSimulationModeState(getSimulationMode());
  }, []);

  // Pesanan & teknisi: seed awal langsung tampil, lalu direkonsiliasi service.
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [technicians, setTechnicians] = useState<Technician[]>(TECHNICIANS_DATA);

  // Data master statis (tidak termasuk cakupan operasi Fase 2).
  const services: ServiceItem[] = SERVICES_DATA;
  // Pelanggan = state agar pelanggan hasil registrasi ikut tampil & resolve.
  const [customers, setCustomers] = useState<CustomerUser[]>(INITIAL_CUSTOMERS);
  // Task 01-02 Week 12: nama profil global + persistence (AsyncStorage).
  const [profileName, setProfileName] = useState<string | null>(null);
  // Task 02 Week 12: preferensi sapaan di-hydrate saat aplikasi dimulai.
  const [showFullName, setShowFullNameState] = useState(false);

  useEffect(() => {
    let mounted = true;
    const hydrate = async () => {
      try {
        const [savedName, savedShowFullName] = await Promise.all([
          AsyncStorage.getItem(PROFILE_NAME_STORAGE_KEY),
          AsyncStorage.getItem(SHOW_FULL_NAME_STORAGE_KEY),
        ]);
        if (!mounted) return;
        if (savedName) setProfileName(savedName);
        if (savedShowFullName !== null) {
          setShowFullNameState(savedShowFullName === 'true');
        }
      } catch {
        // Hydration gagal: biarkan nilai default agar app tetap jalan.
      }
    };
    hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const updateProfileName = useCallback(async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setProfileName(trimmed);
    try {
      await AsyncStorage.setItem(PROFILE_NAME_STORAGE_KEY, trimmed);
    } catch {
      // Simpan gagal: state in-memory tetap diperbarui untuk sesi ini.
    }
  }, []);

  const setShowFullName = useCallback(async (value: boolean) => {
    setShowFullNameState(value);
    try {
      await AsyncStorage.setItem(SHOW_FULL_NAME_STORAGE_KEY, String(value));
    } catch {
      // Simpan gagal: state in-memory tetap diperbarui untuk sesi ini.
    }
  }, []);

  const register = useCallback(
    async (input: RegisterInput): Promise<RegisterResult> => {
      const result = await authService.register(input);
      if (!result.ok) {
        return { ok: false, message: result.error.message };
      }
      // Tambahkan profil pelanggan ke state agar login berikutnya resolve ke
      // profil yang benar (bukan fallback cust-1) dan tampil di daftar pelanggan.
      const user = result.data;
      const newCustomer: CustomerUser = {
        id: user.refId ?? user.id,
        name: user.name,
        email: user.email,
        phone: user.phone ?? '',
        address: user.address ?? '',
      };
      setCustomers((prev) =>
        prev.some((c) => c.id === newCustomer.id) ? prev : [...prev, newCustomer]
      );
      return { ok: true };
    },
    []
  );

  // Peran efektif & turunan autentikasi.
  const sessionRole: UserRole | null = session?.role ?? null;
  const role: UserRole | null =
    authStatus === 'authenticated' && session
      ? demoViewRole ?? session.role
      : null;
  const isDemoPreviewing: boolean =
    authStatus === 'authenticated' && session
      ? demoViewRole !== null && demoViewRole !== session.role
      : false;

  // Profil pelanggan & teknisi EFEKTIF (mengikuti sesi + pratinjau demo).
  const defaultCustomer = INITIAL_CUSTOMERS[0];
  const currentUser = useMemo<CustomerUser>(() => {
    let baseUser = defaultCustomer;
    if (session?.role === 'customer' && session.user.refId) {
      baseUser = customers.find((c) => c.id === session.user.refId) ?? defaultCustomer;
    }
    if (profileName) {
      return { ...baseUser, name: profileName };
    }
    return baseUser;
  }, [customers, defaultCustomer, session, profileName]);

  const currentTechnician = useMemo<Technician | null>(() => {
    if (role !== 'technician' || !session) return null;
    const targetId =
      demoViewTechnicianId ??
      (session.role === 'technician' ? session.user.refId ?? null : null);
    if (!targetId) return null;
    return technicians.find((t) => t.id === targetId) ?? null;
  }, [role, session, demoViewTechnicianId, technicians]);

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
    if (mountedRef.current) {
      setIsRefreshing(true);
    }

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
        setIsRefreshing(false);
      }
      return;
    }

    // Abaikan respons basi: mutasi/refetch yang lebih baru sudah dimulai.
    if (!mountedRef.current || seq !== syncSeqRef.current) {
      if (mountedRef.current && seq !== syncSeqRef.current) {
        // Jika ada seq lebih baru, jangan ubah isRefreshing yang dimiliki yang lebih baru
      }
      return;
    }

    let pendingSyncError: ACareError | null = null;

    if (ordersResult.ok) {
      setOrders(reconcileOrders(ordersResult.data));
      setLastSyncAt(new Date().toISOString());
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
      if (!pendingSyncError && ordersResult.ok) {
        setLastSyncAt((prev) => prev ?? new Date().toISOString());
      }
    } else if (!pendingSyncError) {
      pendingSyncError = {
        source: 'sync',
        code: techniciansResult.error.code,
        message: techniciansResult.error.message,
      };
    }

    // Sinkronisasi berikutnya yang sukses (null) membersihkan peringatan lama.
    setSyncError(pendingSyncError);
    if (mountedRef.current && seq === syncSeqRef.current) {
      setIsRefreshing(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    await refreshFromService();
  }, [refreshFromService]);

  // Sinkronisasi awal: seed sudah tampil, refetch menyelaraskan dengan server.
  // Sinkronisasi eksternal yang disengaja pada mount diperbolehkan; penonaktifan
  // rule `set-state-in-effect` karena `refreshFromService` bersifat async
  // (setState hanya terjadi setelah await, bukan sinkron dalam efek).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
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

  // ── Nilai Konteks ─────────────────────────────────────────────────────────

  const contextValue = useMemo<ACareContextType>(
    () => ({
      authStatus,
      session,
      sessionRole,
      demoViewRole,
      demoMode: DEMO_MODE,
      isDemoPreviewing,
      role,
      login,
      register,
      logout,
      setDemoViewRole,
      simulationMode: simulationModeState,
      setSimulationMode,
      currentUser,
      currentTechnician,
      updateProfileName,
      showFullName,
      setShowFullName,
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
      isRefreshing,
      lastSyncAt,
      refresh,
      stats,
    }),
    [
      authStatus,
      session,
      sessionRole,
      demoViewRole,
      isDemoPreviewing,
      role,
      login,
      register,
      logout,
      setDemoViewRole,
      simulationModeState,
      setSimulationMode,
      currentUser,
      currentTechnician,
      updateProfileName,
      showFullName,
      setShowFullName,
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
      isRefreshing,
      lastSyncAt,
      refresh,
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