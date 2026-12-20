/**
 * Layout Modul 2 — `_layout.tsx` + `<Stack.Screen>`.
 *
 * Stack ini mengelompokkan seluruh halaman demo praktikum. Header bawaan
 * disembunyikan karena setiap halaman memakai `PraktikumHeader` sendiri agar
 * tampilan konsisten di iOS, Android, dan web.
 */

import { Stack } from 'expo-router';

import { PraktikumThemeProvider } from '@/context/praktikum-theme-context';

export default function PraktikumLayout() {
  return (
    <PraktikumThemeProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" options={{ title: 'Fitur Tambahan' }} />
        <Stack.Screen name="modul1" options={{ title: 'Dasar UI' }} />
        <Stack.Screen name="modul2" options={{ title: 'Navigasi & State' }} />
        <Stack.Screen name="todo-async" options={{ title: 'Daftar Tugas' }} />
        <Stack.Screen name="teknisi/index" options={{ title: 'Direktori Teknisi' }} />
        <Stack.Screen name="teknisi/[id]" options={{ title: 'Detail Teknisi' }} />
        <Stack.Screen name="docs/index" options={{ title: 'Dokumentasi' }} />
        <Stack.Screen name="docs/[...slug]" options={{ title: 'Dokumentasi' }} />
      </Stack>
    </PraktikumThemeProvider>
  );
}
