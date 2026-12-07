/**
 * Modul 1 — Sintaks & UI Dasar (halaman demo terisolasi).
 *
 * Halaman ini merangkum bukti Codelab 1–5 Modul 1:
 *  - Komponen dasar: View, Text, Image, TextInput, Button, Pressable,
 *    ScrollView, FlatList.
 *  - Internal styling (`StyleSheet.create` lokal), external styling
 *    (`@/styles/praktikum`), dan inline styling dinamis.
 *  - Ionicons `information-circle` & `hand-left` (Codelab 4).
 *  - Custom function, map(), FlatList, dan primitive `for...of`.
 *  - Type, interface, dan array of objects.
 *
 * Tidak menyentuh alur booking/login/admin/teknisi ACare.
 */

import { Ionicons } from '@expo/vector-icons';
import { ReactElement, useState } from 'react';
import {
  Button,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PraktikumHeader } from '@/components/praktikum/praktikum-header';
import { ACareColors } from '@/constants/theme';
import { praktikumStyles as ext } from '@/styles/praktikum';

// ─── Type & Array of Objects (Materi 5.5) ────────────────────────────────────

type DemoCategory = 'Cuci AC' | 'Servis AC' | 'Isi Freon';

interface DemoService {
  id: string;
  name: string;
  category: DemoCategory;
  price: number;
  tags: string[];
}

const DEMO_SERVICES: DemoService[] = [
  {
    id: 'demo-1',
    name: 'Cuci AC Single Split',
    category: 'Cuci AC',
    price: 75_000,
    tags: ['cepat', 'rutin'],
  },
  {
    id: 'demo-2',
    name: 'Servis AC Tidak Dingin',
    category: 'Servis AC',
    price: 120_000,
    tags: ['diagnosis', 'perbaikan'],
  },
  {
    id: 'demo-3',
    name: 'Isi Freon R32',
    category: 'Isi Freon',
    price: 250_000,
    tags: ['freon', 'pendinginan'],
  },
];

const COLOR_OPTIONS = ['#0284C7', '#0F766E', '#B45309'] as const;

// ─── Custom Function (Materi 5.3) ────────────────────────────────────────────

/** Format angka menjadi Rupiah tanpa bergantung pada locale perangkat. */
function formatRupiah(value: number): string {
  return `Rp ${value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

/** Custom function dengan parameter bertipe dan nilai kembalian number. */
function getTotalPrice(items: DemoService[]): number {
  return items.reduce((total, item) => total + item.price, 0);
}

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function PraktikumModul1Screen() {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState<string>('');
  const [greeting, setGreeting] = useState<string>('Belum ada sapaan.');
  const [selectedColor, setSelectedColor] = useState<string>(COLOR_OPTIONS[0]);
  const [pressCount, setPressCount] = useState<number>(0);

  const totalPrice = getTotalPrice(DEMO_SERVICES);

  // ─── Primitive Loop (Materi 5.4 C) ─────────────────────────────────────────
  // Dijalankan di dalam komponen agar tidak menyentuh `localStyles` sebelum
  // deklarasinya (menghindari TDZ saat static rendering).
  const primitiveLoopRows: ReactElement[] = [];
  for (const service of DEMO_SERVICES) {
    primitiveLoopRows.push(
      <View key={`primitive-${service.id}`} style={localStyles.loopRow}>
        <Text style={localStyles.loopDot}>•</Text>
        <Text style={ext.bodyText}>
          {service.name} — {formatRupiah(service.price)}
        </Text>
      </View>
    );
  }

  function handleGreeting() {
    const trimmed = name.trim();
    setGreeting(trimmed ? `Halo, ${trimmed}! Selamat belajar React Native.` : 'Nama masih kosong.');
  }

  return (
    <ScrollView
      style={ext.screen}
      contentContainerStyle={[
        ext.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 },
      ]}
      showsVerticalScrollIndicator={false}>
      <PraktikumHeader
        title="Modul 1 — Sintaks & UI Dasar"
        subtitle="Komponen, styling, TypeScript, dan loop"
      />

      {/* 1. Komponen dasar */}
      <View style={ext.card}>
        <Text style={ext.cardTitle}>1. Komponen Dasar</Text>
        <Text style={ext.sectionNote}>
          View, Text, Image, TextInput, Button, Pressable, ScrollView, dan FlatList.
        </Text>

        <Image
          source={require('@/assets/images/icon.png')}
          style={ext.image}
          resizeMode="contain"
          accessibilityLabel="Logo aplikasi ACare"
        />

        <Text style={ext.label}>TextInput + Button</Text>
        <TextInput
          style={ext.input}
          value={name}
          onChangeText={setName}
          placeholder="Tulis nama kamu"
          placeholderTextColor={ACareColors.slate400}
          autoCapitalize="words"
        />
        <Button title="Tampilkan Sapaan" onPress={handleGreeting} color={ACareColors.primary} />
        <View style={localStyles.greetingBox}>
          <Text style={ext.bodyText}>{greeting}</Text>
        </View>

        <Text style={ext.label}>Pressable</Text>
        <Pressable
          style={({ pressed }) => [
            ext.secondaryButton,
            pressed && localStyles.pressedState,
          ]}
          onPress={() => setPressCount((count) => count + 1)}
          accessibilityRole="button"
          accessibilityLabel="Tombol Pressable demo">
          <Text style={ext.secondaryButtonText}>
            Pressable ditekan {pressCount} kali
          </Text>
        </Pressable>
      </View>

      {/* 2. Ionicons — Codelab 4 */}
      <View style={ext.card}>
        <Text style={ext.cardTitle}>2. Ionicons (Codelab 4)</Text>
        <Text style={ext.sectionNote}>
          Ikon diimpor dari package `@expo/vector-icons` yang terpasang melalui Expo.
        </Text>

        <View style={ext.iconRow}>
          <View style={ext.iconBadge}>
            <Ionicons name="information-circle" size={22} color={ACareColors.primary} />
          </View>
          <Text style={ext.bodyText}>informasi-circle — info layanan ACare.</Text>
        </View>

        <View style={ext.iconRow}>
          <View style={ext.iconBadge}>
            <Ionicons name="hand-left" size={22} color={ACareColors.primary} />
          </View>
          <Text style={ext.bodyText}>hand-left — ajakan mencoba demo interaktif.</Text>
        </View>
      </View>

      {/* 3. Styling */}
      <View style={ext.card}>
        <Text style={ext.cardTitle}>3. Internal, External & Inline Styling</Text>
        <Text style={ext.sectionNote}>
          Card ini memakai external style dari `src/styles/praktikum.ts`. Baris
          ringkasan di bawah memakai internal `StyleSheet.create`. Kotak warna
          memakai inline style dinamis.
        </Text>

        <Text style={localStyles.internalLabel}>Internal style — total layanan demo</Text>
        <Text style={localStyles.totalText}>{formatRupiah(totalPrice)}</Text>

        <Text style={ext.label}>Inline style dinamis</Text>
        <View style={ext.row}>
          {COLOR_OPTIONS.map((color) => (
            <Pressable
              key={color}
              onPress={() => setSelectedColor(color)}
              style={[
                localStyles.colorSwatch,
                { backgroundColor: color },
                selectedColor === color && localStyles.colorSwatchSelected,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Pilih warna ${color}`}
            />
          ))}
        </View>
        <View style={[localStyles.inlinePreview, { backgroundColor: selectedColor }]}>
          <Text style={localStyles.inlinePreviewText}>
            style=&#123;&#123; backgroundColor: &apos;{selectedColor}&apos; &#125;&#125;
          </Text>
        </View>
      </View>

      {/* 4. Loop: map */}
      <View style={ext.card}>
        <Text style={ext.cardTitle}>4. Loop dengan map()</Text>
        <Text style={ext.sectionNote}>
          Setiap item array bertipe `DemoService` dirender dengan key unik.
        </Text>
        {DEMO_SERVICES.map((service) => (
          <View key={`map-${service.id}`} style={localStyles.loopRow}>
            <Text style={ext.bodyText}>
              {service.name} • {service.category}
            </Text>
            <Text style={ext.miniPrice}>{formatRupiah(service.price)}</Text>
          </View>
        ))}
      </View>

      {/* 5. Loop: primitive for...of */}
      <View style={ext.card}>
        <Text style={ext.cardTitle}>5. Primitive Loop (for...of)</Text>
        <Text style={ext.sectionNote}>
          Loop dijalankan di luar JSX, hasilnya disimpan dalam array komponen.
        </Text>
        {primitiveLoopRows}
      </View>

      {/* 6. FlatList + array of objects */}
      <View style={ext.card}>
        <Text style={ext.cardTitle}>6. FlatList — Array of Objects</Text>
        <Text style={ext.sectionNote}>
          FlatList hanya merender item yang terlihat (lazy loading).
        </Text>
        <FlatList
          data={DEMO_SERVICES}
          horizontal
          keyExtractor={(item) => `flat-${item.id}`}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={ext.horizontalList}
          renderItem={({ item }) => (
            <View style={ext.miniCard}>
              <Text style={ext.miniTitle}>{item.name}</Text>
              <Text style={ext.pillText}>{item.category}</Text>
              <Text style={ext.miniPrice}>{formatRupiah(item.price)}</Text>
              <Text style={ext.pillText}>{item.tags.join(' • ')}</Text>
            </View>
          )}
        />
      </View>

      <Text style={ext.footerNote}>
        Halaman demo Modul 1 — terisolasi dari alur utama ACare.
      </Text>
    </ScrollView>
  );
}

// ─── Internal Styling (Materi 3.1) ───────────────────────────────────────────

const localStyles = StyleSheet.create({
  greetingBox: {
    backgroundColor: ACareColors.primaryLight,
    borderRadius: 10,
    padding: 10,
  },
  pressedState: {
    opacity: 0.7,
  },
  internalLabel: {
    fontSize: 12,
    color: ACareColors.slate500,
  },
  totalText: {
    fontSize: 20,
    fontWeight: '800',
    color: ACareColors.primaryDark,
  },
  colorSwatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: ACareColors.white,
  },
  colorSwatchSelected: {
    borderColor: ACareColors.slate900,
  },
  inlinePreview: {
    borderRadius: 12,
    padding: 14,
    marginTop: 2,
  },
  inlinePreviewText: {
    color: ACareColors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  loopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 3,
  },
  loopDot: {
    fontSize: 14,
    color: ACareColors.primary,
  },
});
