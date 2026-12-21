# ACare

ACare adalah aplikasi mobile layanan servis AC berbasis React Native + Expo.
Aplikasi ini mendukung tiga peran: **Customer**, **Admin**, dan **Teknisi**.

## Fitur Utama

- **Customer**: masuk akun demo, melihat beranda, memesan layanan servis AC,
  mengisi alamat/jadwal/catatan, mengambil lokasi/peta, memotret unit AC
  (kamera) yang ikut tersimpan ke pesanan, serta memantau **Pesanan** (aktif)
  dan **Riwayat** (selesai/dibatalkan).
- **Admin**: melihat ringkasan operasional dan mengelola pesanan.
- **Teknisi**: melihat pesanan yang ditugaskan dan memperbarui status pengerjaan.
- **Akun**: tab tunggal yang menggantikan Profil + Pengaturan. Berisi identitas
  dan preferensi, keamanan (PIN/biometrik), notifikasi, status akun/koneksi,
  uji API terlindungi, dan keluar. Rute lama `/settings` otomatis dialihkan ke
  halaman Akun. Tab customer jadi empat: Home, Pesanan, Riwayat, Akun.

## Autentikasi Demo (Simulasi Lokal)

Autentikasi pada aplikasi ini adalah **simulasi lokal** untuk demo, **bukan
keamanan produksi**:

- Seluruh data & verifikasi kredensial berjalan **in-process di perangkat**
  (mock service). Tidak ada server, tidak ada token yang divalidasi pihak mana pun.
- **Sesi** disimpan di `expo-secure-store` (iOS/Android, terenkripsi di
  keychain/keystore) dan **in-memory di web** (hilang saat halaman di-refresh).
- Guard navigasi (`Stack.Protected`) hanya pengalaman UX, **bukan otorisasi backend**.
- Password plaintext **tidak disimpan** di aplikasi: yang tersimpan hanya
  `salt + SHA-256 digest` (lihat `src/constants/auth-demo.ts`). Nilai
  plaintext berikut didokumentasikan karena ini hanya akun demo.

### Akun demo

Password demo berlaku untuk semua akun: **`acare-2026`**

| Peran | Email |
| --- | --- |
| Customer | `customer@acare.demo` |
| Admin | `admin@acare.demo` |
| Technician | `technician@acare.demo` |

### Catatan penting

- Fitur **"Ganti Peran"** (menu akun) adalah pratinjau **demo terpisah dari
  autentikasi** — mengubah tampilan area, bukan login, bukan otorisasi.
  Pratinjau lintas peran hanya untuk akun admin; customer/teknisi hanya melihat
  perannya sendiri. Pratinjau teknisi memakai identitas tetap `tech-1`.
- Di **web**, sesi bersifat sementara (in-memory): refresh halaman akan
  mengembalikan ke layar login.

## Menjalankan Aplikasi

1. Install dependencies

   ```bash
   npm install
   ```

2. Jalankan aplikasi

   ```bash
   npx expo start
   ```

Opsi target: development build, Android emulator, iOS simulator, Expo Go, atau web.

## Build Android (Preview)

Build APK preview terbaru (commit `702e7e9`) tersedia di EAS:

- https://expo.dev/accounts/nsrilh/projects/project_mobile/builds/c88faa84-0ea8-4c35-ba9e-76242aba6d3f

Perintah build:

```bash
npx eas-cli build --platform android --profile preview
```

## Catatan Teknis

- Data ACare utama masih memakai **mock in-process** (default).
- Fondasi HTTP client ada di `src/services/http/`, tetapi HTTP **tidak aktif
  otomatis**. Mode dipilih eksplisit lewat `EXPO_PUBLIC_SERVICE_MODE`
  (`mock`/`http`) dan butuh `EXPO_PUBLIC_API_URL` untuk mode HTTP.
- Jangan menyimpan secret/token/password pada variabel `EXPO_PUBLIC_*` karena
  nilainya ter-inline ke bundle. Gunakan `.env.example` sebagai referensi.
