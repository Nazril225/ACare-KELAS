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
        <Stack.Screen name="index" options={{ title: 'Hub Praktikum' }} />
        <Stack.Screen name="modul1" options={{ title: 'Modul 1 — Sintaks & UI' }} />
        <Stack.Screen name="modul2" options={{ title: 'Modul 2 — React & Router' }} />
        <Stack.Screen name="todo-async" options={{ title: 'Modul 9 — Todo Async' }} />
        <Stack.Screen name="teknisi/index" options={{ title: 'Direktori Teknisi' }} />
        <Stack.Screen name="teknisi/[id]" options={{ title: 'Detail Teknisi' }} />
        <Stack.Screen name="docs/index" options={{ title: 'Dokumentasi Demo' }} />
        <Stack.Screen name="docs/[...slug]" options={{ title: 'Dokumentasi Demo' }} />
      </Stack>
    </PraktikumThemeProvider>
  );
}
