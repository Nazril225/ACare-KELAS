# Pengujian & Bukti Runtime

Dokumen ini mencatat pengujian yang **benar-benar dijalankan** pada
`PROJECT_ACARE_KELAS`, bukan sekadar klaim. Tanggal pengujian: 13 November 2026.

## Peta Alur Singkat (struktur tab)

| Tab | Isi utama | Bukti materi |
| --- | --- | --- |
| Home | Sapaan dan ringkasan layanan | Week 1, Week 12 |
| Pesanan | Fokus ke pesanan **Aktif**; filter **Semua / Aktif / Selesai / Dibatalkan** | Week 10 (lokasi & geofence di alur booking) |
| Riwayat | Pesanan **Selesai atau Dibatalkan** | Regresi alur ACare |
| Profil | Identitas, **Simpan Nama**, notifikasi, **Keluar (Logout)** | Week 11, Week 12 |
| Pengaturan | Preferensi, keamanan, API terlindungi, status koneksi | Week 3, Week 5, Week 6, Week 12 |

Peran yang ditampilkan di Profil dan Pengaturan adalah **Peran akun**
(`sessionRole`). Saat pratinjau demo aktif, keterangan **"Sedang melihat sebagai
… (pratinjau demo)"** sengaja dipisah supaya tidak tertukar dengan peran login.
Pratinjau peran tetap dipertahankan sebagai bukti Week 5A/12, tetapi dibatasi:
lintas peran hanya untuk akun admin; customer/teknisi hanya melihat perannya
sendiri.

## 1. Lingkungan

| Item | Nilai |
| --- | --- |
| OS | macOS (Darwin) |
| Node.js | `v24.21.0` |
| npm | `11.19.0` |
| Expo CLI | `58.1.15` |
| Expo SDK | `58.0.0` (`expo` terpasang `58.0.19`) |
| React Native | `0.88.0` |
| Branch | `main` |
| HEAD saat mulai | `d397ebf7b012bd4a5fecff99f116f6b37f35ae1e` |

## 2. Pemeriksaan Otomatis

| Perintah | Hasil | Catatan |
| --- | --- | --- |
| `npx tsc --noEmit` | **PASS** (exit 0) | Tidak ada error TypeScript. |
| `npx eslint src --cache=false` | **PASS** (exit 0, 0 error) | File sumber bersih. |
| `npx eslint . --cache=false` | **PASS dengan 1 warning** | Warning hanya “Unused eslint-disable directive” di file generated `.expo/types/router.d.ts`. |
| `npx expo export --platform web` | **PASS** | Semua rute diekspor ke `dist/`, termasuk `/praktikum`, `/praktikum/modul1`, `/praktikum/modul2`, `/praktikum/teknisi`, `/praktikum/teknisi/[id]`, `/praktikum/docs`, dan `/praktikum/docs/[...slug]`. |
| `npx expo config --type public` | **PASS** | Plugin `expo-camera` dan `expo-sensors` terbaca; Android mendapat `android.permission.CAMERA`. |
| `npx expo-doctor` | **PARTIAL** (19/20) | Gagal pada kesesuaian versi: 19 paket patch/minor lebih lama dari yang diharapkan SDK 58. Tidak di-upgrade karena perubahan dependency harus disetujui. |

## 3. Uji API Eksternal (Modul 3)

Endpoint yang dipakai hanya HTTPS:

```bash
curl -s -D - "https://dummyjson.com/users?limit=2&select=id,firstName,lastName,email,image,address,company"
```

Hasil: **HTTP/2 200**, `content-type: application/json`, dan payload berisi
array `users` dengan field yang dipetakan ke `DirectoryTechnician`.

Uji runtime di browser (setelah login demo):

- Daftar awal: **12 user** DummyJSON tampil.
- Pencarian `Emily` memakai tombol **Cari (.then)**:
  - Log Metro: `[DirektoriTeknisi] .then() → 2 user`
  - UI: “MENAMPILKAN 2 USER DUMMYJSON” dengan Emily Johnson dan Emily Brown.
- Detail user id `1`: menampilkan Emily Johnson, email, telepon, kota, negara,
  perusahaan, dan jabatan dari hasil pemetaan Interface.
- URL sumber yang ditampilkan: `https://dummyjson.com/users/1`.

## 4. Uji Runtime Web

Pengujian dilakukan dengan Chrome headless (viewport 390×844, device scale
factor 2) terhadap `npx expo start --web`, login sebagai
`customer@acare.demo` / `acare-2026`.

| Langkah | Hasil |
| --- | --- |
| Login akun demo customer | PASS — masuk ke Home “Halo, Ahmad!”. |
| Home → tombol “Fitur Tambahan” | PASS — membuka `/praktikum`. |
| Hub → Dasar UI | PASS — komponen, styling, loop, Ionicons tampil. |
| Hub → Navigasi & State | PASS — counter, timer, ref, useMemo, context, tombol router tampil. |
| Tombol “Ganti Aksen Context” | PASS — aksen berubah. |
| Tombol `setParams()` | PASS — parameter `demo` berubah tanpa pindah layar. |
| Kembali dari Navigasi & State | PASS — log `[PraktikumModul2] Unmounted — interval dibersihkan`. |
| Hub → Direktori Teknisi | PASS — 12 user termuat dari DummyJSON. |
| Pencarian `.then()` | PASS — 2 user untuk “Emily”. |
| Tap kartu teknisi | PASS — halaman detail `/praktikum/teknisi/1` menampilkan data hasil mapping. |
| Hub → Dokumentasi | PASS — indeks docs tampil. |
| Docs → `/panduan/modul-2` | PASS — catch-all route menangkap dua segmen. |
| Home → Sensor & Kamera | PASS (web fallback) — halaman tampil dan memberi tahu bahwa accelerometer tidak tersedia di web. |

Log Metro yang relevan:

```text
[PraktikumModul2] Mounted
[PraktikumModul2] Unmounted — interval dibersihkan
[DirektoriTeknisi] .then() → 2 user
[SensorDemo] Accelerometer tidak didukung di web. Gunakan runtime native (iOS/Android/dev build) untuk membaca sensor fisik.
```

## 5. Uji Regresi Peran ACare

Dijalankan dengan login demo pada tiga peran untuk memastikan guard dan
dashboard lama tidak rusak:

| Peran | Langkah | Hasil |
| --- | --- | --- |
| Admin | Login `admin@acare.demo` | PASS — “Dashboard Admin” dan ringkasan 6 pesanan tampil. |
| Teknisi | Login `technician@acare.demo` | PASS — “Dashboard Teknisi” milik Budi Santoso dan ringkasan 2 pesanan tampil. |
| Customer | Login lalu tekan “Pesan Layanan” | PASS — halaman “Pesan Layanan / Langkah 1 dari 2” dan daftar layanan tampil. |

## 6. Screenshot Bukti

Screenshot `00`–`08` diambil dari runtime web (Chrome headless, 13 Nov 2026)
dan disimpan di `docs/screenshots/`. Screenshot ini bukti alur utama sebelum
perubahan UI login/role terbaru; belum ada screenshot login baru dan menu role
yang sudah dibatasi.

| File | Isi |
| --- | --- |
| `00-home-customer.png` | Home customer setelah login, dengan tombol Fitur Tambahan dan Sensor & Kamera. |
| `01-hub-praktikum.png` | Hub `/praktikum` berisi tautan Modul 1–3, docs, dan sensor. |
| `02-modul1-sintaks-ui.png` | Bukti Modul 1: komponen, Ionicons, styling, loop. |
| `03-modul2-react-router.png` | Bukti Modul 2: hooks, context, router, `setParams`, Link. |
| `04-modul3-direktori-teknisi.png` | 12 user DummyJSON tampil di FlatList. |
| `05-modul3-detail-teknisi.png` | Dynamic route detail user id 1. |
| `06-docs-index.png` | Indeks dokumentasi catch-all. |
| `07-docs-catchall.png` | Catch-all `/docs/panduan/modul-2`. |
| `08-sensor-week7.png` | Halaman sensor/kamera Week 7 di web (fallback accelerometer). |

## 7. Pengujian Manual yang Masih Diperlukan (Perangkat Fisik)

Lingkungan ini tidak memiliki iPhone/Android fisik. Langkah berikut harus
dijalankan untuk menaikkan status Week 7 dan kesiapan kamera dari
**UNVERIFIED** menjadi **PASS**.

### A. Accelerometer, threshold, getaran

1. Jalankan `npx expo start`, lalu buka proyek di Expo Go pada iPhone/Android
   (atau development build karena `app.json` memakai config plugin).
2. Login `customer@acare.demo` / `acare-2026`.
3. Home → **Sensor & Kamera**.
4. Izinkan akses motion bila diminta.
5. Gerakkan/miringkan perangkat:
   - Nilai **X**, **Y**, **Z** harus berubah real-time.
   - Console Metro harus menampilkan `[SensorDemo] X:… Y:… Z:… | mag:…`.
6. Goyangkan perangkat melewati threshold `1.8`:
   - Banner **GOYANG TERDETEKSI!** muncul.
   - Perangkat bergetar ±150 ms.
   - Log `[SensorDemo] GOYANG TERDETEKSI!` muncul.
7. Tekan **Hentikan Pemantauan**; nilai berhenti berubah dan status menjadi
   `stopped`. Tekan **Restart Listener**; pembacaan kembali aktif.

### B. Kamera

1. Masih di halaman Sensor, gulir ke **Sensor Kamera**.
2. Tekan **Minta Izin Kamera**, lalu izinkan.
3. Preview kamera tampil; status berubah menjadi “Kamera siap”.
4. Tekan **Ambil Foto**; hasil foto tampil dan status “Foto berhasil diambil”.
5. Tekan **Ambil Ulang**; preview kembali tampil.

### C. Catatan perangkat

- **iOS Simulator** umumnya tidak menyediakan accelerometer dan kamera fisik;
  gunakan iPhone asli.
- **Android Emulator** dapat memakai virtual sensors, tetapi getaran dan kamera
  tetap perlu diverifikasi pada perangkat.
- Config plugin `expo-camera`/`expo-sensors` memerlukan build ulang native
  (development build/EAS) agar string izin iOS masuk ke `Info.plist`. Expo Go
  memakai izin bawaan Expo Go.

## 8. Bahan Tanya Jawab (Latihan)

1. **Mengapa response API perlu Interface?**
   Agar bentuk data yang datang dari luar dapat divalidasi dan dipetakan ke
   objek yang aman dipakai UI; field yang hilang diberi fallback.
2. **Apa beda `async/await` dan `.then()`?**
   Keduanya menangani Promise. `async/await` membuat alur terlihat sinkron dan
   mudah dibaca; `.then()` merangkai callback. Di project ini keduanya
   dibuktikan pada service yang sama.
3. **Kapan `resolve()` dan `reject()` dipanggil?**
   Pada `withTimeout()`: `resolve(value)` saat operasi selesai tepat waktu,
   `reject(error)` saat timeout atau operasi gagal.
4. **Mengapa memakai `useMemo`?**
   Untuk menyimpan hasil perhitungan turunan agar tidak dihitung ulang saat
   render yang tidak mengubah dependensi.
5. **Mengapa `useRef` tidak memicu render?**
   Ref menyimpan nilai mutable yang tidak ikut sistem render; cocok untuk
   handle input, timer, atau subscription. Nilai yang perlu tampil di UI harus
   dipindahkan ke state.
6. **Apa beda `push()`, `back()`, `replace()`?**
   `push()` menambah riwayat, `back()` kembali, `replace()` mengganti layar
   aktif tanpa menambah riwayat.
7. **Apa fungsi `_layout.tsx` dan `<Stack.Screen>`?**
   Menentukan navigator bersama untuk folder route dan mendaftarkan/mengatur
   layar di dalamnya.
8. **Apa itu catch-all route?**
   File `[...slug].tsx` menangkap satu atau banyak segmen URL; params `slug`
   dapat berupa array.
9. **Mengapa memakai HTTPS?**
   Untuk mengenkripsi data dalam perjalanan dan menghindari pemblokiran
   mixed-content; endpoint DummyJSON diakses lewat HTTPS.
10. **Mengapa data DummyJSON bukan teknisi ACare?**
    Karena hanya data demo untuk latihan API eksternal; data teknisi ACare
    tetap berasal dari mock lokal dan tidak dicampur.

## 9. Skenario Modifikasi Live (Latihan)

1. **Modul 1:** tambah layanan ke `DEMO_SERVICES`, lalu pastikan total Rupiah
   dan daftar `map()`/`for...of` ikut berubah.
2. **Modul 1:** ubah warna aksen `COLOR_OPTIONS` dan buktikan inline style
   berubah tanpa mengubah external style.
3. **Modul 2:** ubah `hitungBiaya()` menjadi harga berbeda, lalu jelaskan
   mengapa `useMemo` ikut menghitung ulang.
4. **Modul 2:** tambah tombol `router.push()` ke halaman detail teknisi dengan
   parameter id tertentu.
5. **Modul 3:** tambah field baru (mis. `age`) dari DummyJSON ke Interface dan
   tampilkan di kartu/detail.
6. **Modul 3:** ubah `limit` atau kata kunci pencarian, lalu jelaskan alur
   `fetch` → `json()` → mapping.
7. **Week 7:** ubah `SHAKE_THRESHOLD` dan `SHAKE_COOLDOWN_MS`, lalu uji ulang
   di perangkat.

## 10. Kesimpulan Pengujian

- Build, TypeScript, lint sumber, dan export web: **PASS**.
- Modul 1–3: bukti kode dan runtime web **PASS**; Q&A/live coding menunggu sesi.
- Week 7: implementasi kode **PASS**; pembacaan sensor, getaran, dan kamera
  pada perangkat fisik **UNVERIFIED** sampai langkah Bagian 6 dijalankan.
- Modul 4–7: **SOURCE GAP**.

## 11. Langkah Uji di HP (Week 3/5/6/10/11/12)

Kode sudah lengkap, tetapi beberapa bukti di bawah **masih harus dijalankan di
perangkat fisik**. Expo Go tidak cukup untuk Face ID dan geofence latar
belakang — pakai development build:

```bash
npx expo start --dev-client
```

Pindai QR memakai aplikasi **development build ACare**, bukan Expo Go. Build
native dibuat dengan `eas build --profile development --platform android`
(atau `ios`) agar plugin `expo-local-authentication`, `expo-location`, dan
`expo-notifications` benar-benar terpasang.

| Minggu | Langkah uji | Yang harus terlihat |
| --- | --- | --- |
| Week 3 | Settings → **Keamanan** → aktifkan PIN 4–8 digit, lalu tekan **Buka Kunci dengan Biometrik**. Daftarkan Face ID/sidik jari di pengaturan HP lebih dulu. | Status PIN `aktif`; prompt biometrik OS muncul dan berhasil. Jika hardware tidak ada, tombol disable dan teks jujur "tidak tersedia". |
| Week 5 | Login → Settings → **API Terlindungi** → **Uji Request dengan Token**, lalu **Profil → Keluar (Logout)** dan ulangi. | Token dikirim sebagai `Authorization: Bearer <token>`; sukses menampilkan 200 + profil. Setelah logout, respons `401 UNAUTHORIZED`. Tanpa `EXPO_PUBLIC_API_URL`, status diberi label **simulasi lokal**. |
| Week 6 | Matikan internet → Settings → **Status Koneksi** → tekan **Coba Lagi**; nyalakan lagi. | Teks "Tidak ada koneksi internet. Periksa koneksi Anda dan coba lagi." → lalu "Terhubung (WIFI/CELLULAR)". Mode simulasi tetap bisa diuji lewat menu avatar. |
| Week 10 | Booking → **Ambil Lokasi Saat Ini** → **Aktifkan Geofence Latar Belakang**. Saat diminta izin, pilih **Always / Always Allow / Izinkan sepanjang waktu**. Keluar lalu masuk area kampus `-7.9666, 112.6326` radius 500 m. | Status "Geofence aktif"; notifikasi lokal judul **ACare** muncul saat masuk area. Tekan **Matikan Geofence** setelah uji agar GPS tidak terus aktif. |
| Week 11 | Profil → **Notifikasi** → **Daftarkan Perangkat / Ambil Token** → **Kirim Notifikasi Contoh** → **Kirim Notifikasi ke Perangkat**. Uji juga saat app foreground, background, dan ditutup; ketuk notifikasinya. | Token perangkat (Expo Push Token) tampil; baris **Pendaftaran perangkat** berubah dari "Belum didaftarkan" menjadi "Tersimpan di server" (atau jujur "SIMULASI LOKAL" bila backend belum ada). Ketukan notifikasi membuka halaman orders. |
| Week 12 | **Profil** → ubah nama → tekan **Simpan Nama** → buka Home dan Settings → di **Settings** toggle "Tampilkan nama lengkap" → tutup dan buka ulang aplikasi. | Nama yang sama tampil di ketiga halaman; preferensi tetap aktif setelah restart (AsyncStorage). |

Cara mengecek bukti:

- **Android:** `adb logcat | grep -i -E 'ACare|TaskManager|Expo'`, dan lihat
  panel notifikasi untuk notifikasi geofence/push.
- **iOS:** buka **Console.app**, filter proses `ACare`, lalu lihat notifikasi di
  Notification Center.
- Pastikan kanal Android **Area Layanan ACare** aktif agar notifikasi geofence
  tidak disenyapkan.

Tabel ini sengaja belum berisi status PASS: pengisiannya menjadi bukti runtime
yang dilakukan di HP.

## 12. Week 14 — Release Candidate (EAS Build & Final QA)

Project sudah terhubung ke EAS `@nsrilh/project_mobile`. Untuk demo Week 14
digunakan profil `preview` karena menghasilkan APK yang bisa dipasang langsung:

```bash
npx eas-cli build --platform android --profile preview
```

Hasil build: _diisi setelah build selesai_ (URL artifact + sha256).

Pasang di HP fisik:

```bash
adb install -r /path/to/ACare-preview.apk
```

Atau buka halaman build di `https://expo.dev` memakai HP yang sama, lalu unduh
dan pasang APK. Nama label di build ini sudah dinetralisir: **Fitur Tambahan**,
**Sensor & Kamera**, **API Terlindungi**, dan **Status Koneksi**.

| No | Skenario final QA (Week 14) | Status | Bukti |
| --- | --- | --- | --- |
| 1 | Jalankan alur utama login → Home → booking → pesanan dari awal sampai akhir. | UNVERIFIED | |
| 2 | Navigasi semua tab dan halaman detail berjalan tanpa error. | UNVERIFIED | |
| 3 | API/HTTP dan konektivitas: online, offline, lalu retry. | UNVERIFIED | |
| 4 | Permission lokasi, kamera, dan biometrik sesuai kebutuhan fitur. | UNVERIFIED | |
| 5 | Notifikasi lokal dan push diuji (lihat Bagian 11). | UNVERIFIED | |
| 6 | Ukuran layar phone/tablet dan orientasi tetap nyaman. | UNVERIFIED | |
| 7 | Tampilkan satu skenario error dan recovery (mis. timeout → retry). | UNVERIFIED | |
| 8 | APK terpasang, aplikasi terbuka, dan artifact bisa didemonstrasikan. | UNVERIFIED | |

Isi kolom **Bukti** dengan screenshot/log setelah skenario benar-benar dijalankan.
Status PASS hanya boleh ditulis jika ada bukti dari binary hasil build, bukan
dari Expo Go atau development mode.
