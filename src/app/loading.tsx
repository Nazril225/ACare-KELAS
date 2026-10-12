/**
 * LoadingScreen — Layar sementara saat memulihkan sesi tersimpan (Fase 5A).
 *
 * Menghindari kilatan layar login bagi pengguna yang sesinya masih dipulihkan
 * dari SecureStore (native) / memori (web). Splash overlay tetap ditampilkan
 * oleh `AnimatedSplashOverlay` di atasnya.
 */

import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { ACareColors } from '@/constants/theme';

export default function LoadingScreen() {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={ACareColors.primary} />
      <Text style={styles.caption}>Memulihkan sesi…</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: ACareColors.slate50,
  },
  caption: {
    fontSize: 13,
    color: ACareColors.slate500,
  },
});