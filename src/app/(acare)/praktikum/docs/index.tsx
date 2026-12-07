/**
 * Dokumentasi demo — halaman indeks.
 *
 * Menjadi titik masuk untuk demonstrasi catch-all route `docs/[...slug]`.
 */

import { Link, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PraktikumHeader } from '@/components/praktikum/praktikum-header';
import { ACareColors } from '@/constants/theme';
import { praktikumStyles as ext } from '@/styles/praktikum';

const CONTOH_SLUG = [
  {
    label: '/panduan/modul-2',
    description: 'Dua segmen slug: panduan dan modul-2.',
    slug: ['panduan', 'modul-2'],
  },
  {
    label: '/api/dummyjson/users',
    description: 'Tiga segmen slug untuk meniru dokumentasi API.',
    slug: ['api', 'dummyjson', 'users'],
  },
  {
    label: '/referensi',
    description: 'Satu segmen slug saja.',
    slug: ['referensi'],
  },
];

export default function PraktikumDocsIndexScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={ext.screen}
      contentContainerStyle={[
        ext.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 },
      ]}
      showsVerticalScrollIndicator={false}>
      <PraktikumHeader
        title="Dokumentasi Demo"
        subtitle="Catch-all route [...slug]"
      />

      <View style={ext.card}>
        <Text style={ext.cardTitle}>Apa yang didemokan?</Text>
        <Text style={ext.sectionNote}>
          File `docs/[...slug].tsx` menangkap jumlah segmen URL berapa pun.
          Halaman ini menampilkan hasil `useLocalSearchParams()` dan tombol
          untuk menambah segmen secara dinamis.
        </Text>
      </View>

      <View style={ext.card}>
        <Text style={ext.cardTitle}>Pilih contoh URL</Text>
        {CONTOH_SLUG.map((contoh) => (
          <Link
            key={contoh.label}
            href={{
              pathname: '/(acare)/praktikum/docs/[...slug]',
              params: { slug: contoh.slug },
            }}
            asChild>
            <TouchableOpacity
              style={localStyles.linkRow}
              accessibilityRole="link"
              accessibilityLabel={`Buka dokumentasi ${contoh.label}`}>
              <View style={localStyles.linkTextBlock}>
                <Text style={localStyles.linkTitle}>{contoh.label}</Text>
                <Text style={ext.sectionNote}>{contoh.description}</Text>
              </View>
              <Text style={localStyles.chevron}>→</Text>
            </TouchableOpacity>
          </Link>
        ))}
      </View>

      <View style={ext.card}>
        <Text style={ext.cardTitle}>Tanpa segmen</Text>
        <Text style={ext.sectionNote}>
          Route ini juga bisa dibuka langsung lewat tombol push ke catch-all
          dengan satu segmen awal.
        </Text>
        <TouchableOpacity
          style={ext.primaryButton}
          onPress={() =>
            router.push({
              pathname: '/(acare)/praktikum/docs/[...slug]',
              params: { slug: ['mulai'] },
            })
          }
          accessibilityRole="button"
          accessibilityLabel="Buka catch-all dengan segmen mulai">
          <Text style={ext.primaryButtonText}>Buka /docs/mulai</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: ACareColors.slate50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    padding: 12,
  },
  linkTextBlock: {
    flex: 1,
    gap: 2,
  },
  linkTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: ACareColors.primaryDark,
  },
  chevron: {
    fontSize: 16,
    fontWeight: '800',
    color: ACareColors.primary,
  },
});
