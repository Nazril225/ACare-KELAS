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
        title="Hub Praktikum"
        subtitle="Bukti Modul 1–3, Modul 9, dan sensor Week 7"
      />

      <View style={localStyles.introCard}>
        <Text style={ext.cardTitle}>Halaman demo terisolasi</Text>
        <Text style={ext.sectionNote}>
          Semua halaman di bawah ini hanya untuk demonstrasi praktikum. Data
          ACare asli tidak diubah dan alur booking/login tetap berjalan seperti
          biasa.
        </Text>
      </View>

      <View style={localStyles.section}>
        <Text style={ext.label}>Modul 1 — Sintaks & UI Dasar</Text>
        <DemoLinkCard
          title="Komponen, Style & TypeScript"
          description="View, Text, Image, TextInput, Button, Pressable, FlatList, Ionicons, internal/external/inline style, custom function, loop, dan array of objects."
          icon="code-slash-outline"
          badge="Modul 1"
          onPress={() => router.push('/(acare)/praktikum/modul1')}
        />
      </View>

      <View style={localStyles.section}>
        <Text style={ext.label}>Modul 2 — React & Expo Router</Text>
        <DemoLinkCard
          title="State, Effect, Context & Navigasi"
          description="useState, useEffect, useRef, useMemo, useContext, push/back/replace/canGoBack/setParams, Link, nested layout, dan Stack.Screen."
          icon="albums-outline"
          badge="Modul 2"
          onPress={() => router.push('/(acare)/praktikum/modul2')}
        />
      </View>

      <View style={localStyles.section}>
        <Text style={ext.label}>Modul 3 — API Eksternal</Text>
        <DemoLinkCard
          title="Direktori Teknisi (DummyJSON)"
          description="Ambil data https://dummyjson.com/users lewat HTTPS, petakan ke Interface, lalu tampilkan sebagai daftar + halaman detail."
          icon="people-outline"
          badge="Modul 3"
          onPress={() => router.push('/(acare)/praktikum/teknisi')}
        />
      </View>

      <View style={localStyles.section}>
        <Text style={ext.label}>Modul 9 — Todo List Async</Text>
        <DemoLinkCard
          title="Todo Async (JSONPlaceholder)"
          description="GET lewat useEffect, loading indicator, POST tambah Todo, PATCH ubah status, dan error handling try/catch. Data simulasi tidak persisten."
          icon="list-outline"
          badge="Modul 9"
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
          title="Sensor & Kamera (Week 7)"
          description="Accelerometer X/Y/Z, deteksi guncangan, getaran, izin kamera, dan pengambilan foto."
          icon="pulse-outline"
          badge="Week 7"
          onPress={() => router.push('/sensor-demo')}
        />
      </View>

      <View style={localStyles.noteCard}>
        <Text style={ext.label}>Catatan kejujuran</Text>
        <Text style={ext.sectionNote}>
          Data teknisi pada Modul 3 berasal dari DummyJSON Users, bukan teknisi
          ACare sungguhan. Modul 4–7 belum memiliki sumber kriteria praktikum,
          sehingga tidak diklaim sebagai bukti yang lengkap.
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
