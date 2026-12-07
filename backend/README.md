# ACare Backend — Tahap 1

Backend mandiri untuk ACare. **`src/` aplikasi mobile tidak disentuh** dan mode HTTP mobile tetap nonaktif (`EXPO_PUBLIC_SERVICE_MODE=mock`).

## Teknologi

- NestJS 12.5.1 + TypeScript 5.9.3 (ESM)
- PostgreSQL 17 melalui Homebrew
- Prisma 7.10.1 + `@prisma/adapter-pg` 7.10.1 + `pg` 8.23.1
- Prefix API `/api/v1`, health check `GET /health` (tanpa prefix, tanpa auth)

## Prasyarat

```sh
brew install postgresql@17
brew services start postgresql@17
createdb -O acare acare_dev
createdb -O acare acare_test
```

Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL` dengan password lokal.

## Perintah

```sh
npm install --save-exact
npx prisma validate
npx prisma generate
npx prisma migrate dev --name init --create-only
# tambahkan CHECK orders_id_format ke migration.sql (lihat bawah)
npx prisma migrate deploy
npx prisma migrate status
npx prisma db seed
npx prisma db seed
npm run build
npm test
```

Untuk pengujian, override `DATABASE_URL` ke `acare_test`. Test menolak berjalan bila database bukan `acare_test`.

## Check constraint ID order

Prisma tidak dapat mengekspresikan `CHECK`. Setelah `migrate dev --create-only`, tambahkan ke `prisma/migrations/<timestamp>_init/migration.sql`:

```sql
ALTER TABLE "orders"
  ADD CONSTRAINT "orders_id_format"
  CHECK ("id" ~ '^AC-[0-9]{4}-[0-9]{3,}$');
```

## Asumsi seed yang terdokumentasi

1. **WIB = UTC+7**: `createdAt` di mock (`YYYY-MM-DD HH:mm`) dikonversi ke instant UTC. Ini adalah asumsi, bukan nilai eksplisit dari sumber data.
2. **Durasi layanan**: `45–60 Menit` → `durationMinutes = 60`, `60–90` → `90`, `30–45` → `45`, `90–120` → `120`, `120–180` → `180` (batas atas rentang).
3. `paid_at` untuk semua order seed adalah `null` karena sumber tidak memiliki waktu pembayaran.
4. Availability `tech-1` tetap `available` sesuai mock.
5. `order_events` dan `payment_attempts` tidak di-seed; tidak ada audit atau pembayaran palsu.

Password demo `acare-2026` (dokumentasi publik di README root) di-hash ulang di server dengan argon2. Salt + digest SHA-256 dari `src/constants/auth-demo.ts` tidak dipakai.

## Batas Tahap 1

Modul `auth` dan `orders` serta endpoint pembayaran **belum** diimplementasikan. Tabel `payment_attempts` dan `order_events` sudah ada untuk menopang pengujian batas unique/idempotensi di database, bukan untuk endpoint aplikasi.
