/**
 * Layanan biometrik ACare — Sprint 02 / Week 3.
 *
 * Memakai `expo-local-authentication` (Fingerprint API / FaceID / TouchID).
 * FaceID tidak didukung di Expo Go — butuh development build; layanan ini
 * melaporkan ketersediaan dengan jujur alih-alih mengarang prompt.
 */

import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

export interface BiometricResult {
  ok: boolean;
  message: string;
}

export async function isBiometricAvailable(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const [hasHardware, isEnrolled] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]);
    return hasHardware && isEnrolled;
  } catch {
    return false;
  }
}

export async function authenticateWithBiometric(): Promise<BiometricResult> {
  if (Platform.OS === 'web') {
    return { ok: false, message: 'Biometrik tidak tersedia di web.' };
  }

  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Buka kunci pengaturan ACare',
      cancelLabel: 'Batal',
    });
    if (result.success) {
      return { ok: true, message: 'Biometrik berhasil. Pengaturan terbuka.' };
    }
    return { ok: false, message: `Otentikasi gagal (${result.error ?? 'ditolak'}).` };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, message: `Biometrik tidak dapat dijalankan: ${message}` };
  }
}
