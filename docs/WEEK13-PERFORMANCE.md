# Week 13 — Performance & Memory Management (ACare)

Catatan implementasi Week 13 untuk konteks ACare. Angka contoh di materi
(38 FPS / 58 FPS, CPU 42% / 28%, RAM 1.8 GB / 1.2 GB) **tidak dipakai** karena
belum diukur pada perangkat demo.

## Task 01 — Monitor performance

- Dashboard Admin menampilkan `PerformanceBadge` hanya di development.
- Badge menghitung FPS dari `requestAnimationFrame` yang benar-benar terjadi
  dalam jendela 1 detik, lalu berhenti setelah satu sampel.
- CPU dan RAM tidak dibaca dari JavaScript Expo Go. Ambil dari Android Studio
  Profiler, Xcode Instruments, atau React Native DevTools saat demo.

| Metrik | Sebelum optimasi | Sesudah optimasi | Sumber |
| --- | --- | --- | --- |
| FPS | diisi dari badge saat demo | diisi dari badge saat demo | `PerformanceBadge` |
| CPU | diisi dari profiler | diisi dari profiler | Android Studio / Xcode |
| RAM | diisi dari profiler | diisi dari profiler | Android Studio / Xcode |

Cara ambil baseline: buka Dashboard Admin, biarkan badge selesai satu sampel,
catat FPS, lalu rekam CPU/RAM di profiler. Ulangi setelah optimasi dan setelah
navigasi berulang untuk perbandingan yang sama.

## Task 02 — Optimize rendering

- Dashboard sudah memakai `useMemo` untuk statistik dan `recentOrders`.
- `handleOrderPress` kini `useCallback` sehingga referensinya stabil.
- `AdminOrderCard` kini `React.memo`, jadi kartu tidak ikut render ulang ketika
  state lain di dashboard berubah.
- Komponen lain sengaja tidak dimemoisasi karena belum ada bukti re-render
  yang bermasalah.

## Task 03 — Prevent memory leak

- `PerformanceBadge` membatalkan `requestAnimationFrame` di cleanup dan tidak
  setState setelah unmount.
- Cleanup notifikasi Week 11 (`subscription.remove()`) dan `AppState` Week 12
  sudah ada di `src/app/_layout.tsx`; tidak diduplikasi.
- Uji singkat: buka Dashboard Admin → detail order → kembali, ulangi 10 kali.
  Pastikan badge tidak menambah sampel aktif dan grafik memori profiler tidak
  menunjukkan tren naik terus.
