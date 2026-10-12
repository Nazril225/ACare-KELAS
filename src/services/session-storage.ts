/**
 * Persistensi sesi ACare — NATIVE (iOS / Android / tvOS).
 *
 * Menggunakan `expo-secure-store` (terenkripsi di keychain/keystore perangkat).
 * `expo-secure-store` TIDAK tersedia di web → platform web memakai implementasi
 * in-memory di `session-storage.web.ts` (dipilih otomatis oleh resolver Metro).
 *
 * Yang disimpan hanyalah `AuthSession` (tanpa password/plaintext apa pun).
 */

import * as SecureStore from 'expo-secure-store';

import { AuthSession } from '@/types/auth';
import { parseAuthSession } from './auth-mapper';

const SESSION_KEY = 'acare.session.v1';

/** Pulihkan sesi tersimpan; `null` bila tidak ada atau bentuknya tidak valid. */
export async function loadSession(): Promise<AuthSession | null> {
  try {
    const raw = await SecureStore.getItemAsync(SESSION_KEY);
    if (!raw) return null;
    const parsed = parseAuthSession(JSON.parse(raw));
    return parsed.ok ? parsed.data : null;
  } catch {
    // Storage tidak tersedia / data korup → anggap tidak ada sesi.
    return null;
  }
}

/** Simpan sesi; `false` bila gagal (mis. SecureStore tidak tersedia). */
export async function saveSession(session: AuthSession): Promise<boolean> {
  try {
    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}

/** Hapus sesi tersimpan (diabaikan bila tidak ada sesi / gagal). */
export async function clearSession(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  } catch {
    // Tidak ada sesi yang perlu dihapus → abaikan.
  }
}