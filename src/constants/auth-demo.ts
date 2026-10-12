/**
 * Konfigurasi & akun demo autentikasi ACare (Fase 5A).
 *
 * SIMULASI KULIAH, BUKAN KEAMANAN PRODUKSI:
 *  - Kredensial diverifikasi secara lokal dengan SHA-256; ini TIDAK memberi
 *    keamanan nyata (digest + salt dapat dibaca dari bundle, tidak ada server,
 *    tidak ada rate limiting, token tidak divalidasi siapa pun).
 *  - Satu-satunya tujuan menyimpan digest (bukan plaintext) adalah melatih
 *    disiplin "jangan pernah menyimpan/memersistenkan password plaintext".
 *  - Password demo (plaintext) hanya didokumentasikan di README untuk penilai.
 */

import { DemoAccountRecord } from '@/types/auth';

/** Aktifkan fitur demo "Ganti Peran" (terpisah dari autentikasi). */
export const DEMO_MODE = true;

/** Teknisi yang dipakai saat pratinjau demo peran teknisi (keputusan Fase 5A). */
export const DEMO_TECHNICIAN_ID = 'tech-1';

/**
 * Akun demo. Hanya salt + passwordDigest yang disimpan.
 * passwordDigest = SHA256(salt + '<password demo>') — lihat README untuk nilai
 * plaintext lengkap; nilainya diketahui publik dan sengaja BUKAN rahasia.
 */
export const DEMO_ACCOUNT_RECORDS: DemoAccountRecord[] = [
  {
    id: 'acct-customer',
    email: 'customer@acare.demo',
    role: 'customer',
    refId: 'cust-1',
    salt: '4f61ad1c65f2c38a20b7afdda732fc72',
    passwordDigest: 'b27198b6f9738ae6ada93d90d34592ded3ee4b251fe89ade96633c48e619f242',
  },
  {
    id: 'acct-admin',
    email: 'admin@acare.demo',
    role: 'admin',
    salt: '708f5fae50d154dbee524e80e2b742b3',
    passwordDigest: '84235ce098a6a107f2ebaba7c7137cfe37bbec27671d216fbbf0aeb0d5ae06a6',
  },
  {
    id: 'acct-technician',
    email: 'technician@acare.demo',
    role: 'technician',
    refId: 'tech-1',
    salt: 'f8f15ce83e7b95be79376261b221f6e3',
    passwordDigest: '9786a2062352a195debae9b1c37589914af9cb6ad79c2a988f2490f5e62e40cc',
  },
];