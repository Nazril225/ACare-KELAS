import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import {
  AppState,
  Platform,
  StyleSheet,
  useColorScheme,
  View,
} from 'react-native';

// AnimatedSplashOverlay dinonaktifkan sementara: dicurigai crash startup di build preview.
// import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { DemoPreviewBanner } from '@/components/demo-preview-banner';
import { ACareProvider, useACare } from '@/context/acare-context';

SplashScreen.preventAutoHideAsync();

// Task 03 (Week 11): handler agar notifikasi tetap tampil saat app foreground.
// expo-notifications hanya mendukung Android/iOS; di web dipanggil akan error.
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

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

// Task 03 (Week 11): baca payload saat notifikasi ditekan lalu navigasi (deep link).
// Observer ini hanya dipasang di native; API notifikasi tidak tersedia di web.
function useNotificationObserver() {
  useEffect(() => {
    if (Platform.OS === 'web') return;

    function redirect(notification: Notifications.Notification) {
      const url = notification.request.content.data?.url;
      if (typeof url === 'string') {
        router.push(url as Parameters<typeof router.push>[0]);
        Notifications.clearLastNotificationResponse();
      }
    }

    const response = Notifications.getLastNotificationResponse();
    if (response?.notification) {
      redirect(response.notification);
    }

    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      redirect(response.notification);
    });

    return () => {
      subscription.remove();
    };
  }, []);
}

// Splash overlay animasi dinonaktifkan, jadi native splash harus ditutup
// begitu RootLayout terpasang (sebelumnya ditutup oleh AnimatedSplashOverlay).
function useHideNativeSplash() {
  useEffect(() => {
    void SplashScreen.hideAsync().catch(() => {
      // Abaikan bila splash sudah tersembunyi atau tidak tersedia.
    });
  }, []);
}

// Task 03 (Week 12): pantau lifecycle app (foreground/background) + cleanup listener.
function useAppLifecycle() {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      console.log('App State:', nextState);
    });

    return () => {
      subscription.remove();
    };
  }, []);
}

export default function RootLayout() {
  useHideNativeSplash();
  useNotificationObserver();
  useAppLifecycle();
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ACareProvider>
        <View style={styles.root}>
          {/* <AnimatedSplashOverlay /> */}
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