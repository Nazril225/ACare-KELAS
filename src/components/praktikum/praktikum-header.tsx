/**
 * Header bersama untuk halaman-halaman praktikum.
 * Memakai Ionicons dari `@expo/vector-icons` (Codelab 4 Modul 1).
 */

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { ACareColors } from '@/constants/theme';

interface PraktikumHeaderProps {
  title: string;
  subtitle?: string;
  /** Label aksesibilitas tombol kembali. */
  backLabel?: string;
}

export function PraktikumHeader({
  title,
  subtitle,
  backLabel = 'Kembali',
}: PraktikumHeaderProps) {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={backLabel}>
        <Ionicons name="arrow-back" size={20} color={ACareColors.primary} />
      </TouchableOpacity>

      <View style={styles.textBlock}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACareColors.white,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: ACareColors.slate900,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    color: ACareColors.slate500,
  },
});
