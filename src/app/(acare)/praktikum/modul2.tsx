/**
 * Modul 2 — React Hooks & Expo Router.
 *
 * Bukti yang ditampilkan:
 *  - `useState`        : counter, input, dan status.
 *  - `useEffect`       : timer berjalan + cleanup saat halaman ditinggalkan.
 *  - `useRef`          : fokus TextInput dan penghitung render.
 *  - `useMemo`         : perhitungan turunan yang di-cache.
 *  - `useContext`      : aksen warna dari PraktikumThemeProvider.
 *  - Router            : push, back, replace, canGoBack, setParams.
 *  - `Link`            : navigasi deklaratif ke rute lain.
 *  - `_layout.tsx` + `<Stack.Screen>` ada di folder yang sama.
 */

import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PraktikumHeader } from '@/components/praktikum/praktikum-header';
import { ACareColors } from '@/constants/theme';
import { usePraktikumTheme } from '@/context/praktikum-theme-context';
import { praktikumStyles as ext } from '@/styles/praktikum';

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

/** Custom function murni yang dipakai bersama useMemo. */
function hitungBiaya(jumlah: number): number {
  return jumlah * 75_000;
}

export default function PraktikumModul2Screen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { accent, accentColor, cycleAccent } = usePraktikumTheme();
  const params = useLocalSearchParams<{ demo?: string }>();

  // ── useState ───────────────────────────────────────────────────────────────
  const [counter, setCounter] = useState<number>(0);
  const [catatan, setCatatan] = useState<string>('');
  const [detik, setDetik] = useState<number>(0);

  // ── useRef ─────────────────────────────────────────────────────────────────
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const focusCountRef = useRef<number>(0);
  const [refInfo, setRefInfo] = useState<string>('Ref belum dipakai.');

  function handleFocusInput() {
    focusCountRef.current += 1;
    // Ref dibaca di event handler, bukan saat render, lalu diringkas ke state
    // agar perubahan terlihat di UI tanpa menjadikan ref sebagai sumber render.
    setRefInfo(`Fokus dipanggil ${focusCountRef.current}× lewat ref.`);
    inputRef.current?.focus();
  }

  // ── useEffect + cleanup ────────────────────────────────────────────────────
  useEffect(() => {
    console.log('[PraktikumModul2] Mounted');
    const timer = setInterval(() => {
      setDetik((value) => value + 1);
    }, 1000);

    return () => {
      clearInterval(timer);
      console.log('[PraktikumModul2] Unmounted — interval dibersihkan');
    };
  }, []);

  // ── useMemo ────────────────────────────────────────────────────────────────
  const totalBiaya = useMemo(() => hitungBiaya(counter), [counter]);
  const hariIni = useMemo(() => HARI[new Date().getDay()], []);
  const canGoBack = router.canGoBack();

  // ── Handler navigasi ───────────────────────────────────────────────────────
  function handlePush() {
    router.push('/(acare)/praktikum/modul1');
  }

  function handleBack() {
    router.back();
  }

  function handleReplace() {
    router.replace('/(acare)/praktikum/docs/diganti-dari-modul-2');
  }

  function handleSetParams() {
    const stamp = new Date().toLocaleTimeString('id-ID');
    router.setParams({ demo: `Diperbarui ${stamp}` });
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
        title="Navigasi & State"
        subtitle="Hooks, context, layout, dan navigasi"
      />

      {/* useState */}
      <View style={ext.card}>
        <Text style={ext.cardTitle}>1. useState</Text>
        <Text style={ext.sectionNote}>
          Counter memakai `setCounter((value) =&gt; value + 1)` agar tidak
          kehilangan update saat beberapa aksi berjalan cepat.
        </Text>
        <Text style={localStyles.bigValue}>{counter}</Text>
        <View style={ext.row}>
          <TouchableOpacity
            style={ext.secondaryButton}
            onPress={() => setCounter((value) => value + 1)}
            accessibilityRole="button"
            accessibilityLabel="Tambah counter">
            <Text style={ext.secondaryButtonText}>+1</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={ext.secondaryButton}
            onPress={() => setCounter((value) => Math.max(0, value - 1))}
            accessibilityRole="button"
            accessibilityLabel="Kurangi counter">
            <Text style={ext.secondaryButtonText}>-1</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={ext.secondaryButton}
            onPress={() => setCounter(0)}
            accessibilityRole="button"
            accessibilityLabel="Reset counter">
            <Text style={ext.secondaryButtonText}>Reset</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* useEffect */}
      <View style={ext.card}>
        <Text style={ext.cardTitle}>2. useEffect + Cleanup</Text>
        <Text style={ext.sectionNote}>
          Timer berjalan sejak halaman dibuka. Saat halaman ditutup,
          `clearInterval` dijalankan dan pesan cleanup muncul di console.
        </Text>
        <Text style={ext.bodyText}>Halaman terbuka: {detik} detik</Text>
        <Text style={ext.sectionNote}>Hari ini: {hariIni}</Text>
      </View>

      {/* useRef */}
      <View style={ext.card}>
        <Text style={ext.cardTitle}>3. useRef</Text>
        <Text style={ext.sectionNote}>
          Ref dipakai untuk memfokuskan TextInput tanpa memicu render ulang.
          Penghitung fokus disimpan di ref lalu diringkas ke state hanya saat
          tombol ditekan.
        </Text>
        <TextInput
          ref={inputRef}
          style={ext.input}
          value={catatan}
          onChangeText={setCatatan}
          placeholder="Contoh: cek freon AC kamar"
          placeholderTextColor={ACareColors.slate400}
        />
        <View style={ext.row}>
          <TouchableOpacity
            style={ext.secondaryButton}
            onPress={handleFocusInput}
            accessibilityRole="button"
            accessibilityLabel="Fokus ke input">
            <Text style={ext.secondaryButtonText}>Fokus Input</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={ext.secondaryButton}
            onPress={() => inputRef.current?.blur()}
            accessibilityRole="button"
            accessibilityLabel="Blur input">
            <Text style={ext.secondaryButtonText}>Blur</Text>
          </TouchableOpacity>
        </View>
        <Text style={ext.sectionNote}>Aktivitas ref: {refInfo}</Text>
        <Text style={ext.bodyText}>
          Catatan: {catatan.trim() ? catatan : '(belum diisi)'}
        </Text>
      </View>

      {/* useMemo */}
      <View style={ext.card}>
        <Text style={ext.cardTitle}>4. useMemo</Text>
        <Text style={ext.sectionNote}>
          `hitungBiaya()` hanya dijalankan ulang saat `counter` berubah. Biaya
          per layanan demo: Rp 75.000.
        </Text>
        <Text style={localStyles.bigValue}>
          Rp {totalBiaya.toLocaleString('id-ID')}
        </Text>
        <Text style={ext.sectionNote}>
          Turunan dari {counter} unit × Rp 75.000
        </Text>
      </View>

      {/* useContext */}
      <View style={ext.card}>
        <Text style={ext.cardTitle}>5. useContext</Text>
        <Text style={ext.sectionNote}>
          Aksen dibaca dari `PraktikumThemeContext` yang disediakan
          `_layout.tsx`. Tombol mengganti nilai context, lalu semua komponen di
          bawah provider ikut berubah.
        </Text>
        <View style={localStyles.accentRow}>
          <View style={[localStyles.accentDot, { backgroundColor: accentColor }]} />
          <Text style={ext.bodyText}>Aksen aktif: {accent}</Text>
        </View>
        <TouchableOpacity
          style={[ext.primaryButton, { backgroundColor: accentColor }]}
          onPress={cycleAccent}
          accessibilityRole="button"
          accessibilityLabel="Ganti aksen context">
          <Text style={ext.primaryButtonText}>Ganti Aksen Context</Text>
        </TouchableOpacity>
      </View>

      {/* Router */}
      <View style={ext.card}>
        <Text style={ext.cardTitle}>6. Expo Router</Text>
        <Text style={ext.sectionNote}>
          `canGoBack()` saat ini: {canGoBack ? 'true' : 'false'}. `setParams`
          mengubah query halaman ini tanpa berpindah layar.
        </Text>
        <Text style={ext.sectionNote}>
          Parameter `demo`: {params.demo ?? '(belum diatur)'}
        </Text>

        <View style={ext.row}>
          <TouchableOpacity
            style={ext.secondaryButton}
            onPress={handlePush}
            accessibilityRole="button"
            accessibilityLabel="Buka halaman Dasar UI">
            <Text style={ext.secondaryButtonText}>push()</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={ext.secondaryButton}
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Kembali">
            <Text style={ext.secondaryButtonText}>back()</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={ext.secondaryButton}
            onPress={handleReplace}
            accessibilityRole="button"
            accessibilityLabel="Replace ke dokumentasi">
            <Text style={ext.secondaryButtonText}>replace()</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={ext.secondaryButton}
            onPress={handleSetParams}
            accessibilityRole="button"
            accessibilityLabel="Set parameter demo">
            <Text style={ext.secondaryButtonText}>setParams()</Text>
          </TouchableOpacity>
        </View>

        <View style={ext.divider} />

        <Text style={ext.label}>Link deklaratif</Text>
        <Link href="/(acare)/praktikum/teknisi" asChild>
          <TouchableOpacity
            style={ext.secondaryButton}
            accessibilityRole="link"
            accessibilityLabel="Buka direktori teknisi lewat Link">
            <Text style={ext.secondaryButtonText}>
              Link ke Direktori Teknisi →
            </Text>
          </TouchableOpacity>
        </Link>
        <Link href="/(acare)/praktikum/docs/panduan/modul-2" asChild>
          <TouchableOpacity
            style={ext.secondaryButton}
            accessibilityRole="link"
            accessibilityLabel="Buka dokumentasi catch-all lewat Link">
            <Text style={ext.secondaryButtonText}>
              Link ke Docs /panduan/modul-2 →
            </Text>
          </TouchableOpacity>
        </Link>
      </View>

      <Text style={ext.footerNote}>
        Layout halaman ini ada di `src/app/(acare)/praktikum/_layout.tsx` dan memakai
        &lt;Stack.Screen&gt; untuk setiap halaman.
      </Text>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  bigValue: {
    fontSize: 28,
    fontWeight: '900',
    color: ACareColors.primaryDark,
  },
  accentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  accentDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
});
