# Matriks Kriteria Praktikum ACare

Dokumen ini memetakan kriteria praktikum yang **tersedia** ke bukti nyata di
repository. Status tidak dinaikkan tanpa bukti. Istilah status:

| Status | Arti |
| --- | --- |
| **PASS** | Kriteria terpenuhi dan sudah diverifikasi (kode + build/uji). |
| **PARTIAL** | Sebagian terpenuhi, atau terpenuhi di kode tetapi belum diuji penuh. |
| **FAIL** | Kriteria tidak terpenuhi. |
| **UNVERIFIED** | Bukti belum dapat diambil di lingkungan ini (mis. perangkat fisik). |
| **BLOCKED** | Tidak dapat dikerjakan karena hambatan eksternal. |
| **SOURCE GAP** | Sumber kriteria tidak tersedia, sehingga tidak dinilai. |

## Sumber Kriteria

| Sumber | Digunakan untuk |
| --- | --- |
| `MODULE 0 - BASIC SETUP.pdf` | Tujuan setup Node.js, Expo, struktur proyek, menjalankan aplikasi. |
| `modul 1 prak.pdf` | Modul 1: komponen, styling, TypeScript, loop, Codelab 1–5. |
| `modul 2 prak.pdf` | Modul 2: React Hooks, Expo Router, layout, Stack.Screen. |
| `modul 3 prak.pdf` | Modul 3: API eksternal, Interface, async, `.then()`/`resolve()`/`reject()`. |
| `week7.pptx` / `WEEK 7.docx` | Checklist accelerometer, permission, X/Y/Z, threshold, getaran, status UI, Expo Go. |
| Slide Week 3–6 | Materi pendukung, **bukan** rubrik penilaian ACare. |

Catatan: PDF praktikum Modul 4–7 **tidak tersedia**. Slide Week 3–6 adalah
materi kuliah bertema PresidentKu, bukan kriteria ACare. Karena itu Modul 4–7
ditandai **SOURCE GAP**, bukan diklaim lulus.

## Modul 0 — Basic Setup

| Kriteria / target | Status | Bukti |
| --- | --- | --- |
| Node.js dan npm terpasang serta dapat dipanggil | PASS | `node -v` → `v24.21.0`; `npm -v` → `11.19.0`. |
| Expo CLI dapat dijalankan | PASS | `npx expo --version` → `58.1.15`. |
| Proyek React Native/Expo dapat dijalankan | PASS | `npx expo start --web` berhasil; screenshot runtime ada di `docs/screenshots/`. |
| Build/export produksi web berhasil | PASS | `npx expo export --platform web` berhasil (semua rute diekspor). |
| Struktur proyek berbasis `src/app` | PASS | `src/app/` berisi route Expo Router; `tsconfig.json` memakai path `@/*`. |
| APK standalone via EAS | UNVERIFIED | Tidak dibangun di lingkungan ini; memerlukan akun/antrean EAS. |
| Kesesuaian versi dependency dengan SDK 58 | PARTIAL | `npx expo-doctor` → 19 paket berada di patch/minor lebih lama dari yang diharapkan SDK 58. Build tetap lolos; tidak di-upgrade agar tidak mengubah versi secara sepihak. |

## Modul 1 — Sintaks & UI Dasar

Halaman bukti: `src/app/(acare)/praktikum/modul1.tsx`
Style eksternal: `src/styles/praktikum.ts`

| Kriteria penilaian | Bobot | Status | Bukti |
| --- | --- | --- | --- |
| Menerapkan deklarasi custom function & loop | 10% | PASS | `formatRupiah()`, `getTotalPrice()`, `DEMO_SERVICES.map()`, `for...of` untuk `primitiveLoopRows`, dan `FlatList`. |
| Menerapkan Type & Array of Objects | 10% | PASS | `type DemoCategory`, `interface DemoService`, `const DEMO_SERVICES: DemoService[]`. |
| Menerapkan inline & external styles | 10% | PASS | External `praktikumStyles` dari `src/styles/praktikum.ts`; internal `StyleSheet.create`; inline dinamis `{ backgroundColor: selectedColor }`. |
| Komponen dasar React Native | Codelab | PASS | `View`, `Text`, `Image`, `TextInput`, `Button`, `Pressable`, `ScrollView`, `FlatList` semuanya dipakai. |
| Ionicons (Codelab 4) | Codelab | PASS | `@expo/vector-icons` terpasang; `information-circle` dan `hand-left` digunakan. |
| Codelab 1–5 dijalankan | 40% (Codelab) | PASS | Seluruh konsep Codelab 1–5 direpresentasikan pada halaman Modul 1 dan build berhasil. |
| Menjawab pertanyaan | 15% | UNVERIFIED | Memerlukan sesi tanya jawab langsung; bahan latihan ada di `docs/PENGUJIAN.md`. |
| Menyelesaikan modifikasi kode live | 15% | UNVERIFIED | Memerlukan sesi live; skenario latihan ada di `docs/PENGUJIAN.md`. |

## Modul 2 — React & Expo Router

Halaman bukti: `src/app/(acare)/praktikum/modul2.tsx`
Layout: `src/app/(acare)/praktikum/_layout.tsx`

| Kriteria penilaian | Bobot | Status | Bukti |
| --- | --- | --- | --- |
| Menerapkan `useState` dan `useEffect` | 10% | PASS | Counter, input, timer; `useEffect` + `clearInterval` cleanup. Log runtime: `[PraktikumModul2] Mounted` lalu `Unmounted — interval dibersihkan`. |
| Menerapkan `push()`, `back()`, dan minimal satu fungsi expo-router lain | 10% | PASS | `router.push()`, `router.back()`, `router.replace()`, `router.canGoBack()`, `router.setParams()`; ditambah `<Link>`. |
| Menerapkan `_layout.tsx` dan `<Stack.Screen>` | 10% | PASS | `src/app/(acare)/praktikum/_layout.tsx` membungkus Stack dan mendaftarkan seluruh `<Stack.Screen>`. |
| Nested route, dynamic route, catch-all route | Target modul | PASS | `teknisi/[id].tsx`, `docs/[...slug].tsx`, dan layout bersarang `/praktikum`. |
| Meneruskan parameter dinamis | Target modul | PASS | `useLocalSearchParams` di detail teknisi dan docs; `router.setParams()` di Modul 2. |
| Menjawab pertanyaan | 15% | UNVERIFIED | Memerlukan sesi langsung; bahan ada di `docs/PENGUJIAN.md`. |
| Menyelesaikan modifikasi kode live | 15% | UNVERIFIED | Memerlukan sesi live; skenario ada di `docs/PENGUJIAN.md`. |

## Modul 3 — API Eksternal

Halaman bukti: `src/app/(acare)/praktikum/teknisi/index.tsx`
Detail: `src/app/(acare)/praktikum/teknisi/[id].tsx`
Data layer: `src/services/dummyjson-technician-service.ts`
Tipe: `src/types/technician-directory.ts`

| Kriteria penilaian | Bobot | Status | Bukti |
| --- | --- | --- | --- |
| Mengambil data External API dan memasukkannya ke Object menggunakan Interface | 10% | PASS | `https://dummyjson.com/users` dipetakan ke `DirectoryTechnician`; response memakai `DummyJsonUser`/`DummyJsonUsersResponse`. Runtime menampilkan 12 user. |
| Menggunakan custom & pre-built async function | 10% | PASS | Custom: `fetchTechnicians`, `fetchTechnicianById`; pre-built: `fetch()`, `response.json()`. |
| Menggunakan `.then()`, `.resolve()`, dan `.reject()` | 10% | PASS | `fetchTechniciansWithThen()` memakai rantai `.then()`; `withTimeout()` memakai `new Promise((resolve, reject) => ...)` dan memanggil keduanya. Runtime log: `[DirektoriTeknisi] .then() → 2 user`. |
| API call melalui HTTPS | Target modul | PASS | Hanya `https://dummyjson.com`; tidak ada endpoint HTTP. `curl -I` mengembalikan HTTP/2 200. |
| Loading, error, retry, dan empty state | Kualitas | PASS | `ActivityIndicator`, banner error + tombol coba lagi, `RefreshControl`, dan empty state. |
| Data demo terpisah dari teknisi ACare | Batasan tugas | PASS | Banner menyatakan data DummyJSON bukan teknisi ACare; alur ACare tidak memakai data ini. |
| Menjawab pertanyaan | 15% | UNVERIFIED | Memerlukan sesi langsung; bahan ada di `docs/PENGUJIAN.md`. |
| Menyelesaikan modifikasi kode live | 15% | UNVERIFIED | Memerlukan sesi live; skenario ada di `docs/PENGUJIAN.md`. |

## Week 7 — Sensor & Kamera

Halaman bukti: `src/app/sensor-demo.tsx`
Konfigurasi izin: `app.json` (`expo-camera`, `expo-sensors`)

| Checklist | Status | Bukti |
| --- | --- | --- |
| Sensor API berhasil digunakan | PASS (kode) | `Accelerometer.addListener`, `setUpdateInterval(100)`, cleanup subscription. |
| Sensor dapat diakses / permission ditangani | PASS (kode) | `Accelerometer.isAvailableAsync()`, `getPermissionsAsync()`, `requestPermissionsAsync()`; `NSMotionUsageDescription` via plugin `expo-sensors`. |
| Nilai X/Y/Z dapat dibaca | PASS (kode) | State `{ x, y, z }` diperbarui dari listener. |
| Data ditampilkan di console | PASS (kode) | Log `[SensorDemo] X:… Y:… Z:… | mag:…`. |
| Data ditampilkan di UI | PASS (kode) | Tiga kotak nilai X/Y/Z + magnitude. |
| Threshold berfungsi | PASS (kode) | `SHAKE_THRESHOLD = 1.8`, cooldown 800 ms, banner “GOYANG TERDETEKSI!”. |
| Getaran (Vibration) bekerja | PASS (kode) / UNVERIFIED (perangkat) | `Vibration.vibrate(150)` saat threshold terlampaui. |
| Status/notifikasi muncul di UI | PASS (kode) | Banner guncangan, status monitoring, status kamera, dan pesan error. |
| Berjalan di Expo Go | UNVERIFIED | Perlu pengujian di perangkat fisik; web menampilkan fallback “accelerometer tidak didukung”. |
| Kamera: izin, preview, ambil foto | PASS (kode) / UNVERIFIED (perangkat) | `useCameraPermissions`, `CameraView`, `takePictureAsync`, preview hasil foto. |
| Pengujian fisik iPhone/Android | UNVERIFIED | Tidak ada perangkat fisik di lingkungan ini. Langkah manual ada di `docs/PENGUJIAN.md`. |

## Week 3/5/6/10/11/12 — Kelengkapan Materi

Status `PASS (kode)` berarti implementasi lolos lint, TypeScript mobile, config
Expo, dan export web. `UNVERIFIED (perangkat)` menunggu langkah di
`docs/PENGUJIAN.md` bagian 11.

| Area | Status | Bukti |
| --- | --- | --- |
| Week 3 — PIN & biometrik | PASS (kode) / UNVERIFIED (perangkat) | `pin-service.ts` menyimpan salt + `SHA256(salt+PIN)` di SecureStore; `biometric-service.ts` memakai `expo-local-authentication` dan jujur bila tidak tersedia. UI di Settings. |
| Week 5 — Token & protected API | PASS (kode) / UNVERIFIED (perangkat) | `http-client.ts` menyisipkan `Authorization: Bearer` otomatis; `protected-api.ts` memakai `GET /auth/me` dan menolak 401 tanpa token; logout menghapus token. |
| Week 6 — Offline, timeout, retry | PASS (kode) / UNVERIFIED (perangkat) | `use-network-status.ts` memakai `getNetworkStateAsync` + `addNetworkStateListener` + cleanup; UI offline dan tombol retry di Settings. Simulasi offline/server-error tetap ada di menu akun. |
| Week 10 — GPS, peta, geofence | PASS (kode) / UNVERIFIED (perangkat) | Booking menampilkan koordinat, akurasi, peta, dan reverse geocoding. `geofence-service.ts` memakai TaskManager + region radius 500 m + notifikasi saat Enter; tombol aktif/matikan tersedia. Perlu development build. |
| Week 11 — Push notification | PASS (kode) / UNVERIFIED (perangkat) | Push token didapat di Profile lalu dikirim via `push-token-service.ts` dengan Bearer; fallback lokal diberi label simulasi. Foreground/background/terminated dan tap deep link masih perlu diuji di HP. |
| Week 12 — State & lifecycle | PASS (kode) / UNVERIFIED (perangkat) | Settings, Home, dan Profile memakai satu `ACareContext`; preferensi nama lengkap dipersistenkan AsyncStorage dan di-hydrate saat restart. |

## Regresi ACare Existing

| Area | Status | Bukti |
| --- | --- | --- |
| Login & guard peran | PASS | Login customer, admin, dan teknisi berhasil; masing-masing masuk ke dashboard yang benar. |
| Booking customer | PASS | Tombol “Pesan Layanan” membuka langkah 1 booking dan menampilkan daftar layanan. |
| Dashboard admin/teknisi | PASS | Ringkasan pesanan admin (6 pesanan) dan teknisi (2 pesanan) tampil. |
| Data/flow ACare existing | PASS (smoke) | `tsc`, lint sumber, dan export web lolos; tidak ada penghapusan fitur. Uji end-to-end seluruh status pesanan belum dilakukan. |
| Adapter HTTP ACare | PASS | Masih stub untuk data ACare; Week 5 menambahkan Bearer + `GET /auth/me` bila `EXPO_PUBLIC_API_URL` diset. Modul 3 tetap memakai service DummyJSON terpisah. |

## Modul 4–7

| Modul | Status | Catatan |
| --- | --- | --- |
| Modul 4 | SOURCE GAP | PDF praktikum tidak tersedia. |
| Modul 5 | SOURCE GAP | PDF praktikum tidak tersedia. |
| Modul 6 | SOURCE GAP | PDF praktikum tidak tersedia. |
| Modul 7 | SOURCE GAP | PDF praktikum tidak tersedia; hanya slide Week 7 (sensor) yang tersedia dan sudah dipetakan di atas. |

## Batasan & Risiko

1. **Perangkat fisik belum diuji.** Semua klaim sensor/kamera hanya level kode
   sampai ada pengujian di iPhone/Android.
2. **`expo-doctor` gagal pada kesesuaian versi.** 19 paket berada di
   patch/minor lebih lama dari yang diharapkan SDK 58. Ini kondisi dependency
   yang sudah ada; tidak diubah tanpa persetujuan karena berisiko regresi.
3. **Modul 4–7 tidak dapat dinilai.** Sumber kriteria tidak tersedia.
4. **Q&A dan live coding tidak dapat diverifikasi dari repository.** Bahan
   latihan disiapkan, tetapi nilainya ditentukan saat sesi praktikum.
5. **Data DummyJSON bukan data ACare.** Halaman Modul 3 hanya demonstrasi API
   eksternal dan tidak terhubung ke booking, admin, atau teknisi ACare.
6. **Adapter HTTP ACare tetap stub.** Tidak diaktifkan; seluruh alur ACare
   existing tetap memakai mock lokal seperti sebelumnya.
