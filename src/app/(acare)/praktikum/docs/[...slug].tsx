/**
 * Catch-all route demo — `docs/[...slug]`.
 *
 * Menampilkan seluruh segmen URL, parameter tambahan, dan navigasi dinamis.
 */

import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PraktikumHeader } from '@/components/praktikum/praktikum-header';
import { ACareColors } from '@/constants/theme';
import { praktikumStyles as ext } from '@/styles/praktikum';

export default function PraktikumDocsCatchAllScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    slug?: string | string[];
    demo?: string;
  }>();

  const segments = Array.isArray(params.slug)
    ? params.slug
    : params.slug
      ? [params.slug]
      : [];

  const joinedSlug = segments.length > 0 ? segments.join(' / ') : '(kosong)';

  return (
    <ScrollView
      style={ext.screen}
      contentContainerStyle={[
        ext.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 },
      ]}
      showsVerticalScrollIndicator={false}>
      <PraktikumHeader
        title="Catch-All Route"
        subtitle={`docs/[...slug] • ${segments.length} segmen`}
      />

      <View style={ext.card}>
        <Text style={ext.cardTitle}>Parameter URL</Text>
        <Text style={ext.label}>slug</Text>
        <Text style={localStyles.mono}>{joinedSlug}</Text>
        <Text style={ext.sectionNote}>
          Jumlah segmen: {segments.length}. File `docs/[...slug].tsx` menangkap
          semua segmen setelah `/docs/`.
        </Text>
        <Text style={ext.label}>demo (query)</Text>
        <Text style={localStyles.mono}>{params.demo ?? '(belum diatur)'}</Text>
      </View>

      <View style={ext.card}>
        <Text style={ext.cardTitle}>Navigasi Dinamis</Text>
        <Text style={ext.sectionNote}>
          `setParams()` mengubah query pada halaman yang sama, sedangkan
          `push()` menambah satu segmen baru ke URL.
        </Text>

        <TouchableOpacity
          style={ext.secondaryButton}
          onPress={() =>
            router.setParams({
              demo: `Diperbarui ${new Date().toLocaleTimeString('id-ID')}`,
            })
          }
          accessibilityRole="button"
          accessibilityLabel="Perbarui parameter demo">
          <Text style={ext.secondaryButtonText}>setParams()</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={ext.secondaryButton}
          onPress={() =>
            router.push({
              pathname: '/(acare)/praktikum/docs/[...slug]',
              params: { slug: [...segments, `segmen-${segments.length + 1}`] },
            })
          }
          accessibilityRole="button"
          accessibilityLabel="Tambah satu segmen URL">
          <Text style={ext.secondaryButtonText}>push() Segmen Baru</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={ext.secondaryButton}
          onPress={() => router.replace('/(acare)/praktikum/docs')}
          accessibilityRole="button"
          accessibilityLabel="Kembali ke indeks dokumentasi">
          <Text style={ext.secondaryButtonText}>replace() ke Indeks Docs</Text>
        </TouchableOpacity>
      </View>

      <View style={ext.card}>
        <Text style={ext.cardTitle}>Kode Inti</Text>
        <Text style={localStyles.code}>
          {`const params = useLocalSearchParams<{
  slug?: string | string[];
  demo?: string;
}>();

const segments = Array.isArray(params.slug)
  ? params.slug
  : params.slug
    ? [params.slug]
    : [];`}
        </Text>
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  mono: {
    fontFamily: 'monospace',
    fontSize: 13,
    color: ACareColors.slate900,
    backgroundColor: ACareColors.slate100,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  code: {
    fontFamily: 'monospace',
    fontSize: 11,
    lineHeight: 17,
    color: ACareColors.slate700,
    backgroundColor: ACareColors.slate100,
    borderRadius: 10,
    padding: 10,
  },
});
