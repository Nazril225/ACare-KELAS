import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StyleSheet, useColorScheme, View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { DemoPreviewBanner } from '@/components/demo-preview-banner';
import { ACareProvider, useACare } from '@/context/acare-context';

SplashScreen.preventAutoHideAsync();

/**
 * RootNavigator — menentukan grup layar aktif berdasarkan status autentikasi
 * dan peran EFEKTIF (`role` = peran sesi atau pratinjau demo "Ganti Peran").
 *
 *  - Memulihkan sesi tersimpan (loading) → layar `loading`
 *  - Belum login (unauthenticated)      → layar `login`
 *  - Customer                          → grup (acare) berisi tab pelanggan
 *  - Admin                             → grup (admin) berisi dashboard operasional
 *  - Technician                        → grup (technician) berisi dashboard teknisi
 *
 * Guard `Stack.Protected` memindahkan layar secara otomatis saat status
 * autentikasi / peran efektif berubah (login / logout / Ganti Peran demo), dan
 * menghapus riwayat grup yang tidak lagi tersedia.
 *
 * Catatan kejujuran: guard ini HANYA pengalaman navigasi, BUKAN otorisasi
 * keamanan — seluruh data tetap mock in-process di klien.
 */
function RootNavigator() {
  const { authStatus, role } = useACare();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={authStatus === 'loading'}>
        <Stack.Screen name="loading" />
      </Stack.Protected>

      <Stack.Protected guard={authStatus === 'unauthenticated'}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack.Protected>

      <Stack.Protected
        guard={authStatus === 'authenticated' && role === 'customer'}>
        <Stack.Screen name="(acare)" />
      </Stack.Protected>

      <Stack.Protected
        guard={authStatus === 'authenticated' && role === 'admin'}>
        <Stack.Screen name="(admin)" />
      </Stack.Protected>

      <Stack.Protected
        guard={authStatus === 'authenticated' && role === 'technician'}>
        <Stack.Screen name="(technician)" />
      </Stack.Protected>

      {/* Rute lama /role-select dipertahankan agar referensi lama tidak patah
          (lihat dashboard teknisi), namun TIDAK pernah tersedia: tautan ke
          /role-select otomatis dialihkan router ke layar yang tersedia. */}
      <Stack.Protected guard={false}>
        <Stack.Screen name="role-select" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ACareProvider>
        <View style={styles.root}>
          <AnimatedSplashOverlay />
          <DemoPreviewBanner />
          <RootNavigator />
        </View>
      </ACareProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});