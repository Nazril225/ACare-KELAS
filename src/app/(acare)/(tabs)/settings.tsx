/**
 * Settings Screen — Compat shim untuk rute lama `/settings`.
 *
 * Tab "Pengaturan" sudah digabung ke dalam tab "Akun" (profile). Rute ini
 * dipertahankan supaya deep link / referensi lama tidak patah, dan langsung
 * mengarahkan ke halaman Akun tempat semua fitur Pengaturan sekarang berada
 * (preferensi, PIN/biometrik, API terlindungi, status koneksi).
 */

import { Redirect } from 'expo-router';

export default function SettingsScreen() {
  return <Redirect href="/(acare)/(tabs)/profile" />;
}
