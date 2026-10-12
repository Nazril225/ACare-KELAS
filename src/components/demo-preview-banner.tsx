/**
 * DemoPreviewBanner — Banner peringatan saat fitur demo "Ganti Peran" aktif.
 *
 * Ditampilkan global (di atas navigator) ketika pengguna sedang melihat area
 * dengan peran berbeda dari akun sesinya. Mencakup peringatan eksplisit bahwa
 * pratinjau ini BUKAN login dan BUKAN otorisasi, serta tombol cepat kembali ke
 * peran akun.
 */

import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ACareColors } from '@/constants/theme';
import { useACare } from '@/context/acare-context';
import { UserRole } from '@/types/acare';

const ROLE_LABELS: Record<UserRole, string> = {
  customer: 'Customer',
  admin: 'Admin',
  technician: 'Teknisi',
};

export function DemoPreviewBanner() {
  const { isDemoPreviewing, role, sessionRole, setDemoViewRole } = useACare();
  const insets = useSafeAreaInsets();

  if (!isDemoPreviewing) return null;

  return (
    <View style={[styles.banner, { paddingTop: insets.top + 8 }]}>
      <Text style={styles.text}>
        Mode Demo — melihat sebagai{' '}
        <Text style={styles.strong}>
          {role ? ROLE_LABELS[role] : 'peran lain'}
        </Text>
        . Bukan login, bukan otorisasi; perubahan hanya di data mock.
      </Text>
      <TouchableOpacity
        style={styles.action}
        activeOpacity={0.8}
        onPress={() => setDemoViewRole(null)}
        accessibilityRole="button"
        accessibilityLabel="Kembali ke peran akun sesi">
        <Text style={styles.actionText}>
          Kembali ke {sessionRole ? ROLE_LABELS[sessionRole] : 'peran akun'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#FEF3C7', // amber muda (peringatan)
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 8,
    zIndex: 10,
  },
  text: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 17,
  },
  strong: {
    fontWeight: '800',
    color: '#78350F',
  },
  action: {
    alignSelf: 'flex-start',
    backgroundColor: '#F59E0B',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '700',
    color: ACareColors.white,
  },
});