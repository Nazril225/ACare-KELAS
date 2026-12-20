# Week 14 — Production Readiness (ACare)

Implementasi Sprint 12 untuk konteks ACare. Fokusnya adalah menyiapkan
aplikasi sebagai kandidat rilis, **bukan mengklaim build produksi sudah
dijalankan**. Bukti runtime yang memerlukan perangkat/EAS sengaja ditandai
belum.

## Ringkasan penerapan

| Aspek | Bukti di repo | Catatan |
| --- | --- | --- |
| UI responsif | `app.json` (`ios.supportsTablet: true`) dan `src/app/(admin)/index.tsx` (`maxWidth: 900`, `alignSelf: 'center'`) | Dashboard tetap memakai safe area insets dari kode sebelumnya. |
| Error handling | `src/components/acare/request-state.tsx` | Klasifikasi ditambah untuk `TIMEOUT`, `VALIDATION_ERROR`, `NOT_FOUND`, `UNAUTHORIZED`, dan `CONFLICT`; tombol retry tetap tersedia. |
| Konfigurasi lingkungan | `.env.example`, `src/services/http/http-config.ts`, `src/services/service-config.ts` | `EXPO_PUBLIC_*` hanya berisi nilai publik; HTTP tidak aktif tanpa mode eksplisit. |
| Mode debug produksi | `src/components/performance-badge.tsx` dipanggil dengan `__DEV__` di Dashboard Admin | Badge FPS tidak ikut bundle produksi. |
| Keamanan | Audit source `src/` dan `app.json` | Tidak ada secret/private key; permission dibatasi sesuai fitur; log hanya diagnostik. |
| Identitas aplikasi | `app.json` | Nama `ACare`, versi `1.0.0`, `android.package`/`versionCode`, `ios.bundleIdentifier`/`buildNumber`, `githubUrl`. |
| Build profile | `eas.json` | Profile `development`, `preview`, dan `production` tersedia. |

## Audit keamanan singkat

- Tidak ada API secret, token, atau private key yang tertanam di source.
- Endpoint eksternal memakai HTTPS (`dummyjson.com`, `jsonplaceholder.typicode.com`,
  `exp.host/--/api/v2/push/send`).
- Permission di `app.json` sesuai fitur: lokasi untuk peta booking, kamera untuk
  demo foto, notifikasi untuk push, sensor untuk demo gerak. Mikrofon dinonaktifkan
  melalui `recordAudioAndroid: false`.
- Log diagnostik tidak menampilkan token atau data sensitif. Log `App State:`
  dari Week 12 dipertahankan karena memang bagian dari materi.
- `EXPO_PUBLIC_*` diberi catatan eksplisit: ter-inline ke bundle, jangan dipakai
  untuk secret.

Catatan: identifier `com.acare.kelas` perlu diverifikasi keunikan serta
kesesuaian akun Expo/Apple/Google sebelum submit ke toko aplikasi.

## Perintah production build

```bash
npx eas-cli build --platform android --profile production
npx eas-cli build --platform ios --profile production
```

Build **belum dijalankan** di sesi ini karena membutuhkan akun EAS dan
credential signing. Setelah build dihasilkan, binary tetap harus dipasang dan
dijalankan pada perangkat nyata sebelum ditandai siap rilis.

## Final QA — status jujur

| Pemeriksaan | Status saat ini |
| --- | --- |
| Lint, TypeScript mobile, export web | Sudah diverifikasi pada Week 13; diulang pada commit ini. |
| Alur login/navigasi utama | Perlu diuji ulang pada build produksi. |
| Notifikasi, lokasi, kamera, sensor | Perlu diuji pada perangkat nyata. |
| Kompatibilitas phone/tablet & Android/iOS | Konfigurasi siap; pengujian perangkat belum dilakukan. |
| Production build, install, dan demo artifact | Belum dilakukan. |

Checklist di materi bukan pengganti bukti. Tandai selesai hanya setelah
skenario benar-benar dijalankan pada hasil build produksi.
