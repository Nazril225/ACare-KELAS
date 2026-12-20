/**
 * Penyimpanan record PIN ACare — WEB.
 *
 * SecureStore tidak tersedia di web, sehingga record disimpan di memori proses
 * saja (sama seperti `session-storage.web.ts`). Kontrak fungsi identik agar
 * pemanggil tidak perlu bercabang platform.
 */

import { PinRecord } from './pin-storage';

let memoryRecord: PinRecord | null = null;

export async function loadPinRecord(): Promise<PinRecord | null> {
  return memoryRecord;
}

export async function savePinRecord(record: PinRecord): Promise<boolean> {
  memoryRecord = record;
  return true;
}

export async function clearPinRecord(): Promise<void> {
  memoryRecord = null;
}
