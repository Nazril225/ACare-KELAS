/**
 * Layanan PIN ACare — Sprint 02 / Week 3.
 *
 * PIN tidak pernah disimpan atau dikirim sebagai plaintext. Yang disimpan di
 * SecureStore adalah `SHA256(salt + PIN)` beserta salt acak per pengguna.
 * Ini adalah simulasi lokal untuk demonstrasi kuliah, bukan skema keamanan
 * produksi (tidak ada rate limiting / server-side verification).
 */

import * as Crypto from 'expo-crypto';

import { clearPinRecord, loadPinRecord, savePinRecord } from './pin-storage';

const MIN_PIN_LENGTH = 4;
const MAX_PIN_LENGTH = 8;

export interface PinOperationResult {
  ok: boolean;
  message: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function hashPin(salt: string, pin: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${pin}`,
    { encoding: Crypto.CryptoEncoding.HEX }
  );
}

function validatePinFormat(pin: string): string | null {
  if (!/^\d+$/.test(pin)) return 'PIN hanya boleh berisi angka.';
  if (pin.length < MIN_PIN_LENGTH || pin.length > MAX_PIN_LENGTH) {
    return `PIN harus ${MIN_PIN_LENGTH}–${MAX_PIN_LENGTH} digit.`;
  }
  return null;
}

export async function hasPin(): Promise<boolean> {
  return (await loadPinRecord()) !== null;
}

export async function setPin(pin: string): Promise<PinOperationResult> {
  const formatError = validatePinFormat(pin);
  if (formatError) return { ok: false, message: formatError };

  const salt = bytesToHex(await Crypto.getRandomBytesAsync(16));
  const digest = await hashPin(salt, pin);
  const saved = await savePinRecord({ salt, digest });
  return saved
    ? { ok: true, message: 'PIN aktif. PIN tidak disimpan apa-adanya.' }
    : { ok: false, message: 'Gagal menyimpan PIN ke penyimpanan aman.' };
}

export async function verifyPin(pin: string): Promise<boolean> {
  const record = await loadPinRecord();
  if (!record) return false;
  const candidate = await hashPin(record.salt, pin);
  return candidate === record.digest;
}

export async function removePin(): Promise<void> {
  await clearPinRecord();
}
