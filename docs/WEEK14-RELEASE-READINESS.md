# Week 14 — Production Readiness (ACare)

Implementasi Sprint 12 untuk konteks ACare. Fokusnya adalah menyiapkan
aplikasi sebagai kandidat rilis, **bukan mengklaim build produksi sudah
dijalankan**. Bukti runtime yang memerlukan perangkat/EAS sengaja ditandai
belum.

## Ringkasan penerapan

| Aspek | Bukti di repo | Catatan |
| --- | --- | --- |
| Alur akun customer | `src/components/app-tabs.tsx`, `src/components/app-tabs.web.tsx`, `src/app/(acare)/(tabs)/profile.tsx`, `src/app/(acare)/(tabs)/settings.tsx` | Tab **Profil + Pengaturan digabung jadi Akun** (4 tab). Semua fitur lama tetap ada dan dikelompokkan: identitas, preferensi, keamanan, notifikasi, status akun, fitur teknis/praktikum, logout. `/settings` jadi redirect; API notifikasi diguard untuk web. |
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

## Build EAS

Project sudah terhubung ke EAS: `@nsrilh/project_mobile`
(project ID `73e19936-878f-44a1-b5bc-f8a37cc6e898`, tersimpan di `app.json`).
Nilai `buildType` produksi juga diperbaiki ke `app-bundle` sesuai skema `eas.json`
terbaru.

```bash
# APK untuk instalasi langsung dan demo (disarankan untuk Week 14)
npx eas-cli build --platform android --profile preview

# AAB untuk distribusi Google Play
npx eas-cli build --platform android --profile production
```

iOS sengaja dilewati karena membutuhkan akun Apple Developer dan credential
signing. Setelah build dihasilkan, binary tetap harus dipasang dan dijalankan
pada perangkat nyata sebelum ditandai siap rilis.

## Definition of Done — Sprint 12

| Kriteria materi | Bukti/status saat ini |
| --- | --- |
| UI final konsisten dan responsif | PASS (kode): `supportsTablet`, `maxWidth: 900`, safe area; tombol praktikum/sensor disembunyikan dari alur customer, rute tetap ada. Tab customer jadi 4 (Home, Pesanan, Riwayat, **Akun**); Profil + Pengaturan digabung tanpa menghapus fitur. |
| Error handling diuji | PASS (kode) / UNVERIFIED (perangkat): `request-state.tsx` + tombol retry; lihat Bagian 12 `PENGUJIAN.md`. |
| Production config dan security ditinjau | PASS (audit): environment, permission, HTTPS, dan logging sudah diperiksa di atas. |
| Application ID dan versioning benar | PASS (config): `com.acare.kelas`, versi `1.0.0`, `versionCode` 1, `buildNumber` 1. |
| Final validation selesai | UNVERIFIED: checklist QA perangkat di Bagian 12 belum diisi. |
| Production build berhasil dibuat | Build Android `preview` dijalankan pada commit ini; hasil dicatat di Bagian 12. |
| Build diinstal dan dijalankan | UNVERIFIED: menunggu instalasi APK di HP. |
| Demo dan bukti pengujian tersedia | UNVERIFIED: menunggu screenshot/log dari perangkat. |

Checklist di materi bukan pengganti bukti. Tandai selesai hanya setelah
skenario benar-benar dijalankan pada hasil build produksi.
