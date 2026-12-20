/**
 * Hub Praktikum — pintu masuk halaman demo Modul 1–3 dan Week 7.
 *
 * Halaman ini terpisah dari alur utama ACare (booking, pesanan, admin,
 * teknisi). Tujuannya agar bukti praktikum mudah dibuka saat presentasi tanpa
 * mengubah data atau navigasi fitur ACare.
 */

import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DemoLinkCard } from '@/components/praktikum/demo-link-card';
import { PraktikumHeader } from '@/components/praktikum/praktikum-header';
import { ACareColors } from '@/constants/theme';
import { praktikumStyles as ext } from '@/styles/praktikum';

export default function PraktikumHubScreen() {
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
        title="Fitur Tambahan"
        subtitle="Kumpulan fitur tambahan ACare"
      />

      <View style={localStyles.introCard}>
        <Text style={ext.cardTitle}>Fitur tambahan</Text>
        <Text style={ext.sectionNote}>
          Semua halaman di bawah ini hanya untuk demonstrasi praktikum. Data
          ACare asli tidak diubah dan alur booking/login tetap berjalan seperti
          biasa.
        </Text>
      </View>

      <View style={localStyles.section}>
        <Text style={ext.label}>Dasar UI</Text>
        <DemoLinkCard
          title="Komponen, Style & TypeScript"
          description="View, Text, Image, TextInput, Button, Pressable, FlatList, Ionicons, internal/external/inline style, custom function, loop, dan array of objects."
          icon="code-slash-outline"
          badge="UI"
          onPress={() => router.push('/(acare)/praktikum/modul1')}
        />
      </View>

      <View style={localStyles.section}>
        <Text style={ext.label}>Navigasi & State</Text>
        <DemoLinkCard
          title="State, Effect, Context & Navigasi"
          description="useState, useEffect, useRef, useMemo, useContext, push/back/replace/canGoBack/setParams, Link, nested layout, dan Stack.Screen."
          icon="albums-outline"
          badge="Router"
          onPress={() => router.push('/(acare)/praktikum/modul2')}
        />
      </View>

      <View style={localStyles.section}>
        <Text style={ext.label}>Data Teknisi</Text>
        <DemoLinkCard
          title="Direktori Teknisi (DummyJSON)"
          description="Ambil data https://dummyjson.com/users lewat HTTPS, petakan ke Interface, lalu tampilkan sebagai daftar + halaman detail."
          icon="people-outline"
          badge="Data"
          onPress={() => router.push('/(acare)/praktikum/teknisi')}
        />
      </View>

      <View style={localStyles.section}>
        <Text style={ext.label}>Daftar Tugas</Text>
        <DemoLinkCard
          title="Todo Async (JSONPlaceholder)"
          description="GET lewat useEffect, loading indicator, POST tambah Todo, PATCH ubah status, dan error handling try/catch. Data simulasi tidak persisten."
          icon="list-outline"
          badge="Todo"
          onPress={() => router.push('./praktikum/todo-async')}
        />
      </View>

      <View style={localStyles.section}>
        <Text style={ext.label}>Referensi & Sensor</Text>
        <DemoLinkCard
          title="Dokumentasi Catch-All Route"
          description="Contoh rute dinamis [...slug], useLocalSearchParams, router.setParams, dan Link ke beberapa kedalaman URL."
          icon="documents-outline"
          badge="Router"
          onPress={() => router.push('/(acare)/praktikum/docs')}
        />
        <DemoLinkCard
          title="Sensor & Kamera"
          description="Accelerometer X/Y/Z, deteksi guncangan, getaran, izin kamera, dan pengambilan foto."
          icon="pulse-outline"
          badge="Sensor"
          onPress={() => router.push('/sensor-demo')}
        />
      </View>

      <View style={localStyles.noteCard}>
        <Text style={ext.label}>Catatan kejujuran</Text>
        <Text style={ext.sectionNote}>
          Data teknisi berasal dari DummyJSON Users, bukan teknisi
          ACare sungguhan. Beberapa materi praktikum belum memiliki sumber
          kriteria, sehingga tidak diklaim sebagai bukti yang lengkap.
        </Text>
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  introCard: {
    backgroundColor: ACareColors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    padding: 14,
    gap: 6,
  },
  section: {
    gap: 8,
  },
  noteCard: {
    backgroundColor: ACareColors.primaryLight,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ACareColors.accent,
    padding: 14,
    gap: 6,
  },
});
