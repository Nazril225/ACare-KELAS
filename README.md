# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## ⚠️ Autentikasi Demo (Fase 5A — Auth Core)

Autentikasi pada aplikasi ini adalah **simulasi lokal** untuk demonstrasi kuliah, **bukan keamanan produksi**:

- Seluruh data & verifikasi kredensial berjalan **in-process di perangkat** (mock service). Tidak ada server, tidak ada token yang divalidasi pihak mana pun.
- **Sesi** disimpan di `expo-secure-store` (iOS/Android, terenkripsi di keychain/keystore) dan **in-memory di web** (hilang saat halaman di-refresh).
- Guard navigasi (`Stack.Protected`) hanya pengalaman UX, **bukan otorisasi backend**.
- Password plaintext **tidak disimpan** di aplikasi: yang tersimpan hanya `salt + SHA-256 digest` (lihat `src/constants/auth-demo.ts`). Nilai plaintext berikut sengaja didokumentasikan di README ini karena dikenal publik dan hanya untuk kelas.

### Akun demo

Password demo berlaku untuk semua akun: **`acare-2026`**

| Peran | Email |
| --- | --- |
| Customer | `customer@acare.demo` |
| Admin | `admin@acare.demo` |
| Technician | `technician@acare.demo` |

### Catatan penting

- Fitur **"Ganti Peran"** (menu akun) adalah pratinjau **demo terpisah dari autentikasi** — mengubah tampilan area, bukan login, bukan otorisasi. Pratinjau lintas peran hanya untuk akun admin; customer/teknisi hanya melihat perannya sendiri. Pratinjau teknisi memakai identitas tetap `tech-1`.
- Di **web**, sesi bersifat sementara (in-memory): refresh halaman akan mengembalikan ke layar login.

## 🌐 Fondasi HTTP Client (Fase 6.0)

Fase 6.0 menambahkan **fondasi HTTP client** (`src/services/http/`) sebagai persiapan integrasi REST API. **Belum ada backend, endpoint, maupun adapter data ACare**, dan **HTTP tidak aktif otomatis**.

- **Mock tetap menjadi implementasi default.** `acareService` masih 100% mock; UI, autentikasi, routing, dan CRUD tidak berubah.
- Base URL dibaca dari variabel opsional `EXPO_PUBLIC_API_URL`. Tanpa nilai tersebut, aplikasi berjalan seperti biasa (mock) dan permintaan HTTP mengembalikan `NETWORK_ERROR` (`status: 0`) — bukan crash.
- `src/services/http/http-client.ts` membungkus `fetch` dan selalu mengembalikan `ApiResult` (tidak melempar error mentah), dengan pemetaan status HTTP ke `ApiErrorCode`.

### Kode error & konvensi `status`

`ApiErrorCode` kini memuat `NETWORK_ERROR` dan `TIMEOUT`. Konvensi `ApiFailure.status`:

- `> 0` → kode status HTTP dari respons yang diterima.
- `0` → **tidak ada respons HTTP** (network error, timeout, atau base URL belum dikonfigurasi).

Pemetaan status HTTP (sementara, tanpa kontrak backend): 400/422 → `VALIDATION_ERROR`; **401 dan 403** → `UNAUTHORIZED`; 404 → `NOT_FOUND`; 409 → `CONFLICT`; 5xx dan 4xx lainnya → `SERVER_ERROR`.

> Keterbatasan yang diketahui: **HTTP 403 dipetakan ke `UNAUTHORIZED`** karena belum ada kode `FORBIDDEN`. Akan ditinjau saat kontrak backend tersedia.

### Konfigurasi environment

Salin `.env.example` menjadi `.env` lalu isi `EXPO_PUBLIC_API_URL` **hanya setelah backend tersedia**. Sesuai konvensi Expo, variabel **wajib** diawali `EXPO_PUBLIC_` dan diakses secara statis (`process.env.EXPO_PUBLIC_API_URL`). **Jangan** menyimpan secret, token, atau password pada variabel `EXPO_PUBLIC_*` — nilainya ter-inline plaintext ke bundle. File `.env` di-ignore Git; `.env.example` tetap dilacak.

### Mode layanan (Fase 6.1)

Transport service dipilih secara **eksplisit** lewat `EXPO_PUBLIC_SERVICE_MODE`:

- `mock` (**default**) — `ACareService` memakai mock API in-process; perilaku aplikasi tidak berubah.
- `http` — `ACareService` memakai adapter HTTP. **Adapter belum tersedia** (stub sementara): setiap panggilan mengembalikan error yang jelas (`NETWORK_ERROR`, `status: 0`) — dengan pesan konfigurasi bila base URL belum diset, atau pesan "Adapter HTTP belum tersedia" bila base URL sudah terisi. Tidak ada request yang dikirim, sehingga `status: 0` (tanpa respons HTTP) dipakai untuk kedua kondisi — **bukan** fallback diam-diam ke mock.

Syarat aktivasi HTTP adalah **dua-duanya**: mode eksplisit `'http'` **dan** `EXPO_PUBLIC_API_URL` terisi. Mengisi `EXPO_PUBLIC_API_URL` saja **tidak** mengaktifkan HTTP. **Jangan** menaruh rahasia di variabel `EXPO_PUBLIC_*`.

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
