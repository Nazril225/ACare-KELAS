/**
 * Persistensi sesi ACare — WEB.
 *
 * SecureStore tidak tersedia di web (lihat docs Expo SDK 57), jadi sesi
 * disimpan di memori proses saja. Konsekuensi yang disengaja:
 *  - Sesi hilang saat halaman di-refresh.
 *  - Tidak ada sesi lintas-tab.
 *
 * Kontrak fungsi identik dengan `session-storage.ts` (native) agar pemanggil
 * tidak tahu platform mana yang aktif.
 */

import { AuthSession } from '@/types/auth';

let memorySession: AuthSession | null = null;

export async function loadSession(): Promise<AuthSession | null> {
  return memorySession;
}

export async function saveSession(session: AuthSession): Promise<boolean> {
  memorySession = session;
  return true;
}

export async function clearSession(): Promise<void> {
  memorySession = null;
}