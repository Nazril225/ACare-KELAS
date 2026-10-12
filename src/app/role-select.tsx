/**
 * RoleSelectScreen — Compat shim rute lama `/role-select` (Fase 5A).
 *
 * Sebelum Fase 5A, route ini adalah layar pemilihan peran. Kini pemilihan
 * identitas digantikan alur LOGIN (Auth Core); fitur "Ganti Peran" menjadi
 * pratinjau demo terpisah lewat menu akun (AccountMenuButton) dan TIDAK lagi
 * lewat route ini.
 *
 * Route dipertahankan (di layout root rute ini di-guard `false`) agar referensi
 * lama tidak patah. Bila tetap terbuka (mis. deep link lama), langsung
 * mengarahkan ke layar yang tersedia sesuai status autentikasi.
 */

import { Redirect } from 'expo-router';

import { useACare } from '@/context/acare-context';

export default function RoleSelectScreen() {
  const { authStatus, role } = useACare();

  if (authStatus === 'loading') {
    return <Redirect href="/loading" />;
  }
  if (authStatus === 'unauthenticated') {
    return <Redirect href="/login" />;
  }
  // Terautentikasi: hanya satu grup yang tersedia di navigator; "/" merujuk ke
  // index grup tersebut (grup peran efektif).
  if (role === 'customer' || role === 'admin' || role === 'technician') {
    return <Redirect href="/" />;
  }
  return <Redirect href="/login" />;
}