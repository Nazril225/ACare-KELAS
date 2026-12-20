/**
 * Penyimpanan record PIN ACare — NATIVE.
 *
 * Hanya menyimpan salt + digest SHA-256, BUKAN PIN plaintext. Media penyimpanan
 * adalah SecureStore (enkripsi perangkat), sesuai Sprint 02 / Week 3.
 */

import * as SecureStore from 'expo-secure-store';

const PIN_RECORD_KEY = 'acare.pinRecord';

export interface PinRecord {
  salt: string;
  digest: string;
}

export async function loadPinRecord(): Promise<PinRecord | null> {
  try {
    const raw = await SecureStore.getItemAsync(PIN_RECORD_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PinRecord>;
    if (
      typeof parsed.salt === 'string' &&
      parsed.salt.length > 0 &&
      typeof parsed.digest === 'string' &&
      parsed.digest.length > 0
    ) {
      return { salt: parsed.salt, digest: parsed.digest };
    }
    return null;
  } catch {
    return null;
  }
}

export async function savePinRecord(record: PinRecord): Promise<boolean> {
  try {
    await SecureStore.setItemAsync(PIN_RECORD_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export async function clearPinRecord(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(PIN_RECORD_KEY);
  } catch {
    // Tidak ada record yang perlu dihapus.
  }
}
