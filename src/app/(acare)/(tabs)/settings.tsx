/**
 * Settings Screen — Sprint 10 / Week 12 (Task 01 & Task 02).
 *
 * Task 01: halaman ini membaca data pengguna yang SAMA dengan Home dan Profile
 * melalui `useACare()` (satu sumber state global).
 * Task 02: preferensi "nama lengkap pada sapaan" disimpan dengan AsyncStorage
 * dan di-hydrate kembali saat aplikasi dibuka (lihat `ACareContext`).
 *
 * Halaman ini sengaja tidak memindahkan demo notifikasi dari Profile; bagian
 * tersebut tetap menjadi bukti Sprint 09 (Week 11).
 */

import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ACareColors } from '@/constants/theme';
import { useACare } from '@/context/acare-context';
import { useNetworkStatus } from '@/hooks/use-network-status';
import {
  authenticateWithBiometric,
  isBiometricAvailable,
} from '@/services/biometric-service';
import { hasPin, removePin, setPin } from '@/services/pin-service';
import { getProtectedProfile } from '@/services/protected-api';

const BOTTOM_NAV_HEIGHT = 80;

const ROLE_LABELS = {
  customer: 'Customer',
  admin: 'Admin',
  technician: 'Teknisi',
} as const;

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    currentUser,
    role,
    showFullName,
    setShowFullName,
    updateProfileName,
    logout,
    refresh,
    simulationMode,
  } = useACare();
  const network = useNetworkStatus();
  const isOffline =
    network.ready &&
    (!network.isConnected || network.isInternetReachable === false);
  const [draftName, setDraftName] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const nameValue = draftName ?? currentUser.name;

  // Week 3: status keamanan dimuat saat halaman dibuka.
  const [pinInput, setPinInput] = useState('');
  const [pinActive, setPinActive] = useState(false);
  const [biometricReady, setBiometricReady] = useState(false);
  const [securityMessage, setSecurityMessage] = useState<string | null>(null);

  // Week 5: bukti token dipakai otomatis pada endpoint terlindungi.
  const [protectedResult, setProtectedResult] = useState<string | null>(null);
  const [protectedBusy, setProtectedBusy] = useState(false);

  // Week 6: retry memakai jalur refresh yang sama dengan layar data.
  const [networkMessage, setNetworkMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const [active, ready] = await Promise.all([hasPin(), isBiometricAvailable()]);
      if (mounted) {
        setPinActive(active);
        setBiometricReady(ready);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleSaveName() {
    const trimmed = nameValue.trim();
    if (!trimmed) {
      setSavedMessage('Nama tidak boleh kosong.');
      return;
    }
    await updateProfileName(trimmed);
    setDraftName(null);
    setSavedMessage('Nama tersimpan. Home dan Profile ikut berubah.');
  }

  async function handleToggleShowFullName(value: boolean) {
    await setShowFullName(value);
    setSavedMessage(
      value
        ? 'Sapaan Home memakai nama lengkap.'
        : 'Sapaan Home memakai nama depan.'
    );
  }

  async function handleSetPin() {
    const result = await setPin(pinInput);
    setSecurityMessage(result.message);
    if (result.ok) {
      setPinInput('');
      setPinActive(true);
    }
  }

  async function handleBiometricUnlock() {
    const result = await authenticateWithBiometric();
    setSecurityMessage(result.message);
  }

  async function handleRemovePin() {
    await removePin();
    setPinActive(false);
    setSecurityMessage('PIN dihapus dari penyimpanan aman.');
  }

  async function handleTestProtectedApi() {
    setProtectedBusy(true);
    try {
      const { result, source } = await getProtectedProfile();
      const label = source === 'server' ? 'server' : 'simulasi lokal';
      setProtectedResult(
        result.ok
          ? `${result.status} · ${label} · ${result.data.name} (${result.data.email})`
          : `${result.status} · ${result.error.code} · ${result.error.message} · ${label}`
      );
    } finally {
      setProtectedBusy(false);
    }
  }

  function handleRetryConnection() {
    setNetworkMessage(
      isOffline
        ? 'Masih offline. Periksa koneksi, lalu tekan lagi.'
        : 'Sinkronisasi ulang dijalankan.'
    );
    void refresh();
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + BOTTOM_NAV_HEIGHT + 24,
        },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Pengaturan</Text>
        <Text style={styles.headerSubtitle}>
          Akun & preferensi — Sprint 10 (Week 12)
        </Text>
      </View>

      {/* Task 01: data yang sama dipakai Home, Profile, dan Settings. */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Data Pengguna Global</Text>
        <View style={styles.identityRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {currentUser.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.identityText}>
            <Text style={styles.identityName}>{currentUser.name}</Text>
            <Text style={styles.identityEmail}>{currentUser.email}</Text>
            <Text style={styles.roleBadge}>
              Peran: {ROLE_LABELS[role ?? 'customer']}
            </Text>
          </View>
        </View>
        <Text style={styles.hint}>
          Sumber: ACareContext. Perubahan nama di sini langsung tampil di Home
          dan Profile.
        </Text>

        <Text style={styles.fieldLabel}>Nama tampilan</Text>
        <TextInput
          style={styles.input}
          value={nameValue}
          onChangeText={setDraftName}
          placeholder="Nama lengkap"
          accessibilityLabel="Nama tampilan pengguna"
        />
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleSaveName}
          accessibilityRole="button"
          accessibilityLabel="Simpan nama pengguna">
          <Text style={styles.primaryButtonText}>Simpan Nama</Text>
        </TouchableOpacity>
      </View>

      {/* Task 02: preferensi dipulihkan dari AsyncStorage saat restart. */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Preferensi Tersimpan</Text>
        <View style={styles.preferenceRow}>
          <View style={styles.preferenceText}>
            <Text style={styles.preferenceTitle}>Tampilkan nama lengkap di Home</Text>
            <Text style={styles.hint}>
              Disimpan dengan AsyncStorage dan dimuat kembali saat aplikasi dibuka.
            </Text>
          </View>
          <Switch
            value={showFullName}
            onValueChange={handleToggleShowFullName}
            accessibilityLabel="Tampilkan nama lengkap di Home"
          />
        </View>
        {savedMessage ? <Text style={styles.feedback}>{savedMessage}</Text> : null}
      </View>

      {/* Week 3: PIN tersimpan sebagai digest, biometrik lewat OS. */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Keamanan (Week 3)</Text>
        <Text style={styles.hint}>
          Status PIN: {pinActive ? 'aktif' : 'belum diaktifkan'} · Biometrik:{' '}
          {biometricReady ? 'tersedia' : 'tidak tersedia di perangkat/web'}
        </Text>
        <TextInput
          style={styles.input}
          value={pinInput}
          onChangeText={setPinInput}
          placeholder="PIN baru (4–8 angka)"
          keyboardType="number-pad"
          secureTextEntry
          accessibilityLabel="PIN baru"
        />
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleSetPin}
          accessibilityRole="button"
          accessibilityLabel="Aktifkan PIN">
          <Text style={styles.primaryButtonText}>Aktifkan / Ganti PIN</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={handleBiometricUnlock}
          disabled={!biometricReady}
          accessibilityRole="button"
          accessibilityLabel="Buka kunci dengan biometrik">
          <Text
            style={[
              styles.secondaryButtonText,
              !biometricReady && styles.disabledText,
            ]}>
            Buka Kunci dengan Biometrik
          </Text>
        </TouchableOpacity>
        {pinActive ? (
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleRemovePin}
            accessibilityRole="button"
            accessibilityLabel="Hapus PIN">
            <Text style={styles.logoutButtonText}>Hapus PIN</Text>
          </TouchableOpacity>
        ) : null}
        {securityMessage ? (
          <Text style={styles.feedback}>{securityMessage}</Text>
        ) : null}
        <Text style={styles.hint}>
          PIN tidak ditampilkan dan tidak disimpan apa-adanya. FaceID perlu
          development build, bukan Expo Go.
        </Text>
      </View>

      {/* Week 5: token dipakai otomatis, logout menghapus token. */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Protected API (Week 5)</Text>
        <Text style={styles.hint}>
          GET /auth/me dikirim dengan Authorization: Bearer &lt;token&gt; dari
          sesi. Tanpa token → 401. Logout menghapus token dari SecureStore;
          uji lagi setelah logout untuk melihat 401.
        </Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleTestProtectedApi}
          disabled={protectedBusy}
          accessibilityRole="button"
          accessibilityLabel="Uji request ke API terlindungi">
          <Text style={styles.primaryButtonText}>
            {protectedBusy ? 'Menguji…' : 'Uji Request dengan Token'}
          </Text>
        </TouchableOpacity>
        {protectedResult ? (
          <Text style={styles.feedback}>{protectedResult}</Text>
        ) : null}
        <Text style={styles.hint}>
          Tanpa EXPO_PUBLIC_API_URL, respons 200 adalah simulasi lokal yang tetap
          memeriksa token — bukan bukti server.
        </Text>
      </View>

      {/* Week 6: deteksi koneksi nyata + retry, bukan sekadar simulasi. */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Koneksi (Week 6)</Text>
        <Text style={styles.hint}>
          {!network.ready
            ? 'Membaca status jaringan perangkat…'
            : isOffline
              ? 'Tidak ada koneksi internet. Periksa koneksi Anda dan coba lagi.'
              : `Terhubung${network.type ? ` (${network.type})` : ''}${
                  network.isInternetReachable === false
                    ? ' — internet belum dapat dijangkau'
                    : ''
                }.`}
        </Text>
        <Text style={styles.hint}>
          Deteksi nyata memakai expo-network. Simulasi Week 6 tetap di menu akun
          (mode: {simulationMode}).
        </Text>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={handleRetryConnection}
          accessibilityRole="button"
          accessibilityLabel="Coba lagi memuat data">
          <Text style={styles.secondaryButtonText}>Coba Lagi (Muat Ulang Data)</Text>
        </TouchableOpacity>
        {networkMessage ? <Text style={styles.feedback}>{networkMessage}</Text> : null}
      </View>

      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={() => router.push('/(acare)/(tabs)/profile')}
        accessibilityRole="button"
        accessibilityLabel="Buka halaman profil">
        <Text style={styles.secondaryButtonText}>Lihat Profil</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.logoutButton}
        onPress={logout}
        accessibilityRole="button"
        accessibilityLabel="Keluar dari akun">
        <Text style={styles.logoutButtonText}>Keluar</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: ACareColors.slate50 },
  content: { paddingHorizontal: 16, gap: 14 },
  header: { marginBottom: 2 },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: ACareColors.slate900,
  },
  headerSubtitle: { fontSize: 12, color: ACareColors.slate500, marginTop: 2 },
  card: {
    backgroundColor: ACareColors.white,
    borderRadius: 14,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: ACareColors.slate800,
  },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: ACareColors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 20, fontWeight: '800', color: ACareColors.primary },
  identityText: { flex: 1, gap: 2 },
  identityName: { fontSize: 15, fontWeight: '700', color: ACareColors.slate900 },
  identityEmail: { fontSize: 12, color: ACareColors.slate500 },
  roleBadge: { fontSize: 11, fontWeight: '700', color: ACareColors.primaryDark },
  hint: { fontSize: 11, color: ACareColors.slate500, lineHeight: 16 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: ACareColors.slate600,
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: ACareColors.slate300,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: ACareColors.slate900,
    backgroundColor: ACareColors.white,
  },
  primaryButton: {
    backgroundColor: ACareColors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryButtonText: { color: ACareColors.white, fontWeight: '700', fontSize: 13 },
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  preferenceText: { flex: 1, gap: 3 },
  preferenceTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: ACareColors.slate800,
  },
  feedback: { fontSize: 12, color: ACareColors.primaryDark },
  secondaryButton: {
    borderWidth: 1,
    borderColor: ACareColors.slate300,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: ACareColors.white,
  },
  secondaryButtonText: { fontSize: 13, fontWeight: '700', color: ACareColors.slate700 },
  disabledText: { color: ACareColors.slate400 },
  logoutButton: {
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
  },
  logoutButtonText: { fontSize: 13, fontWeight: '700', color: '#B91C1C' },
});
