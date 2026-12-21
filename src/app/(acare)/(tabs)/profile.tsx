/**
 * Akun Screen — Halaman akun pelanggan ACare.
 *
 * Tab Profil dan Pengaturan digabung menjadi satu tab "Akun". Semua fitur
 * lama tetap tersedia dan dikelompokkan supaya mudah dipahami:
 *  - Identitas & preferensi (Week 12): ubah nama, sapaan nama lengkap.
 *  - Keamanan (Week 3): PIN tersimpan sebagai digest + biometrik OS.
 *  - Notifikasi (Week 11): izin, token, kirim notifikasi uji, deep link.
 *  - Status akun & aplikasi.
 *  - Fitur teknis/bukti praktikum (Week 5 & Week 6): API terlindungi dan
 *    status koneksi nyata — diletakkan di bawah dengan label jelas agar
 *    tidak membingungkan pengguna awam.
 *
 * Data akun dibaca dari satu sumber (ACareContext), sama seperti Home.
 * Semua API expo-notifications dipanggil hanya di native (bukan web).
 */

import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Platform,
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
import { registerPushToken } from '@/services/push-token-service';
import { getProtectedProfile } from '@/services/protected-api';
import { UserRole } from '@/types/acare';

const BOTTOM_NAV_HEIGHT = 80;

const ROLE_LABELS: Record<UserRole, string> = {
  customer: 'Customer',
  admin: 'Admin',
  technician: 'Teknisi',
};

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const {
    currentUser,
    orders,
    role,
    sessionRole,
    isDemoPreviewing,
    logout,
    updateProfileName,
    showFullName,
    setShowFullName,
    refresh,
    simulationMode,
  } = useACare();
  const network = useNetworkStatus();
  const isOffline =
    network.ready &&
    (!network.isConnected || network.isInternetReachable === false);

  // ── Identitas ──────────────────────────────────────────────────────────────
  const [draftName, setDraftName] = useState<string | null>(null);
  const profileNameInput = draftName ?? currentUser.name;

  // ── Preferensi ─────────────────────────────────────────────────────────────
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  // ── Keamanan (Week 3) ──────────────────────────────────────────────────────
  const [pinInput, setPinInput] = useState('');
  const [pinActive, setPinActive] = useState(false);
  const [biometricReady, setBiometricReady] = useState(false);
  const [securityMessage, setSecurityMessage] = useState<string | null>(null);

  // ── API terlindungi (Week 5) ───────────────────────────────────────────────
  const [protectedResult, setProtectedResult] = useState<string | null>(null);
  const [protectedBusy, setProtectedBusy] = useState(false);

  // ── Koneksi (Week 6) ───────────────────────────────────────────────────────
  const [networkMessage, setNetworkMessage] = useState<string | null>(null);

  // ── Notifikasi (Week 11) ───────────────────────────────────────────────────
  const [permissionStatus, setPermissionStatus] = useState<string>('Belum dicek');
  const [expoPushToken, setExpoPushToken] = useState<string>('');
  const [tokenMessage, setTokenMessage] = useState<string>('');
  const [serverRegistration, setServerRegistration] = useState<string>(
    'Belum didaftarkan'
  );
  const [lastNotification, setLastNotification] = useState<string>(
    'Belum ada notifikasi diterima.'
  );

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

  // Week 11 Task 03: dengarkan notifikasi saat app foreground (native saja).
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
      const { title, body, data } = notification.request.content;
      setLastNotification(
        `Judul: ${title ?? '-'}\nIsi: ${body ?? '-'}\nData: ${JSON.stringify(data ?? {})}`
      );
    });
    return () => receivedSub.remove();
  }, []);

  async function handleLogout() {
    await logout();
  }

  async function handleSaveProfileName() {
    const trimmed = profileNameInput.trim();
    if (!trimmed) {
      Alert.alert('Nama kosong', 'Isi nama terlebih dahulu.');
      return;
    }
    await updateProfileName(trimmed);
    setDraftName(null);
    Alert.alert('Tersimpan', 'Nama profil diperbarui dan disimpan di perangkat.');
  }

  async function handleToggleShowFullName(value: boolean) {
    await setShowFullName(value);
    setSavedMessage(
      value
        ? 'Sapaan di Home sekarang memakai nama lengkap.'
        : 'Sapaan di Home sekarang memakai nama depan.'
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

  // Week 11 Task 01: izin, channel Android, Expo Push Token, daftar ke server.
  async function handleRegisterNotification() {
    if (Platform.OS === 'web') {
      setPermissionStatus('Tidak tersedia di web');
      setTokenMessage('Notifikasi push hanya tersedia di aplikasi iOS/Android.');
      return;
    }
    try {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('acare-default', {
          name: 'Pengumuman ACare',
          importance: AndroidImportance.MAX,
        });
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      setPermissionStatus(finalStatus);
      if (finalStatus !== 'granted') {
        setTokenMessage('Izin notifikasi ditolak. Aktifkan izin di pengaturan perangkat.');
        return;
      }

      const projectId =
        Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
      const token = projectId
        ? (await Notifications.getExpoPushTokenAsync({ projectId })).data
        : (await Notifications.getExpoPushTokenAsync()).data;

      setExpoPushToken(token);

      const registration = await registerPushToken(token);
      if (!registration.result.ok) {
        setServerRegistration(
          `${registration.result.status} · ${registration.result.error.message}`
        );
        setTokenMessage('Registrasi ke server gagal. Periksa status di bawah.');
        return;
      }
      setServerRegistration(
        registration.source === 'server'
          ? `Tersimpan di server (${registration.result.status})`
          : 'SIMULASI LOKAL — belum dikirim ke server'
      );
      setTokenMessage(
        registration.source === 'server'
          ? 'Token berhasil dikirim dan disimpan di server aplikasi.'
          : 'Token didapat, tetapi backend belum dikonfigurasi (simulasi lokal).'
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setPermissionStatus('Gagal');
      setTokenMessage(`Gagal registrasi notifikasi: ${message}`);
    }
  }

  // Week 11 Task 02: notifikasi uji (title, body, data) + deep link.
  async function handleSendTestNotification() {
    if (Platform.OS === 'web') {
      Alert.alert('Tidak tersedia di web', 'Notifikasi hanya bisa diuji di iOS/Android.');
      return;
    }
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Pengumuman ACare',
        body: 'Pesanan servis AC Anda sudah dikonfirmasi. Ketuk untuk lihat detail.',
        data: { url: '/(acare)/(tabs)/orders', source: 'week11-demo' },
      },
      trigger: null,
    });
    Alert.alert(
      'Notifikasi dikirim',
      'Coba ketuk notifikasi untuk membuka halaman Pesanan.'
    );
  }

  // Week 11 Task 02: contoh push server -> Expo Push API.
  async function handleSendExpoPush() {
    if (Platform.OS === 'web') {
      Alert.alert('Tidak tersedia di web', 'Notifikasi hanya bisa diuji di iOS/Android.');
      return;
    }
    if (!expoPushToken) {
      Alert.alert(
        'Token belum ada',
        'Tekan "Daftarkan Perangkat" terlebih dahulu untuk mendapatkan token.'
      );
      return;
    }

    try {
      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: expoPushToken,
          title: 'Pengumuman ACare',
          body: 'Pesanan servis AC Anda sudah dikonfirmasi (dikirim via Expo Push API).',
          data: { url: '/(acare)/(tabs)/orders', source: 'week11-expo-push' },
        }),
      });
      const result = await response.json();
      Alert.alert('Respons Expo Push', JSON.stringify(result));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert('Gagal kirim push', message);
    }
  }

  const myOrders = useMemo(() => {
    return orders.filter((o) => o.customerId === currentUser.id);
  }, [orders, currentUser.id]);

  const activeCount = useMemo(() => {
    return myOrders.filter(
      (o) => o.status !== 'Selesai' && o.status !== 'Dibatalkan'
    ).length;
  }, [myOrders]);

  const completedCount = useMemo(() => {
    return myOrders.filter((o) => o.status === 'Selesai').length;
  }, [myOrders]);

  const firstLetter = currentUser.name.charAt(0).toUpperCase();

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

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Akun</Text>
        <Text style={styles.headerSubtitle}>
          Identitas, preferensi, keamanan, dan bantuan akun Anda
        </Text>
      </View>

      {/* ── Kartu Identitas ─────────────────────────────────────────────────── */}
      <View style={styles.profileCard}>
        <View style={styles.avatarWrap}>
          <Text style={styles.avatarText}>{firstLetter}</Text>
        </View>
        <View style={styles.profileTextWrap}>
          <Text style={styles.profileName}>{currentUser.name}</Text>
          <Text style={styles.profileEmail}>{currentUser.email}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeDot}>●</Text>
            <Text style={styles.roleBadgeText}>
              Peran akun: {sessionRole ? ROLE_LABELS[sessionRole] : 'Customer'}
            </Text>
          </View>
        </View>
      </View>

      {/* ── Ringkasan Pesanan ──────────────────────────────────────────────── */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statNumber}>{myOrders.length}</Text>
          <Text style={styles.statLabel}>Total Pesanan</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statNumber, { color: ACareColors.primary }]}>
            {activeCount}
          </Text>
          <Text style={styles.statLabel}>Sedang Aktif</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statNumber, { color: '#047857' }]}>
            {completedCount}
          </Text>
          <Text style={styles.statLabel}>Selesai</Text>
        </View>
      </View>

      {/* ── Identitas: ubah nama ───────────────────────────────────────────── */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Profil Saya</Text>
        <Text style={styles.noteText}>
          Ubah nama lalu simpan. Nama yang sama dipakai di seluruh aplikasi
          (sumber: ACareContext) dan dipulihkan saat aplikasi dibuka lagi.
        </Text>
        <TextInput
          style={styles.input}
          value={profileNameInput}
          onChangeText={setDraftName}
          placeholder="Nama profil"
          placeholderTextColor={ACareColors.slate400}
        />
        <TouchableOpacity
          style={styles.secondaryBtn}
          activeOpacity={0.85}
          onPress={handleSaveProfileName}
          accessibilityRole="button"
          accessibilityLabel="Simpan nama profil">
          <Text style={styles.secondaryBtnText}>Simpan Nama</Text>
        </TouchableOpacity>
      </View>

      {/* ── Informasi Kontak & Alamat ──────────────────────────────────────── */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Informasi Kontak & Alamat</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Nama Lengkap</Text>
          <Text style={styles.infoValue}>{currentUser.name}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Email</Text>
          <Text style={styles.infoValue}>{currentUser.email}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>No. Telepon / WhatsApp</Text>
          <Text style={styles.infoValue}>{currentUser.phone}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoBlock}>
          <Text style={styles.infoLabel}>Alamat Utama Servis</Text>
          <Text style={styles.addressValue}>{currentUser.address}</Text>
        </View>
      </View>

      {/* ── Preferensi ─────────────────────────────────────────────────────── */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Preferensi</Text>
        <View style={styles.preferenceRow}>
          <View style={styles.preferenceText}>
            <Text style={styles.preferenceTitle}>Tampilkan nama lengkap di Home</Text>
            <Text style={styles.noteText}>
              Pilihan ini disimpan dan tetap berlaku saat aplikasi dibuka lagi.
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

      {/* ── Keamanan (Week 3) ──────────────────────────────────────────────── */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Keamanan</Text>
        <Text style={styles.noteText}>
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
          style={styles.primaryBtn}
          activeOpacity={0.85}
          onPress={handleSetPin}
          accessibilityRole="button"
          accessibilityLabel="Aktifkan atau ganti PIN">
          <Text style={styles.primaryBtnText}>Aktifkan / Ganti PIN</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryBtn}
          activeOpacity={0.85}
          onPress={handleBiometricUnlock}
          disabled={!biometricReady}
          accessibilityRole="button"
          accessibilityLabel="Buka kunci dengan biometrik">
          <Text
            style={[
              styles.secondaryBtnText,
              !biometricReady && styles.disabledText,
            ]}>
            Buka Kunci dengan Biometrik
          </Text>
        </TouchableOpacity>
        {pinActive ? (
          <TouchableOpacity
            style={styles.dangerBtn}
            activeOpacity={0.85}
            onPress={handleRemovePin}
            accessibilityRole="button"
            accessibilityLabel="Hapus PIN">
            <Text style={styles.dangerBtnText}>Hapus PIN</Text>
          </TouchableOpacity>
        ) : null}
        {securityMessage ? (
          <Text style={styles.feedback}>{securityMessage}</Text>
        ) : null}
        <Text style={styles.noteText}>
          PIN tidak disimpan apa-adanya (hanya digest). Biometrik perlu perangkat
          yang mendukung FaceID/sidik jari, bukan web.
        </Text>
      </View>

      {/* ── Notifikasi (Week 11) ───────────────────────────────────────────── */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Notifikasi</Text>
        <View style={styles.infoBlock}>
          <Text style={styles.infoLabel}>Status izin</Text>
          <Text style={styles.infoValue}>{permissionStatus}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoBlock}>
          <Text style={styles.infoLabel}>Token perangkat</Text>
          <Text style={styles.addressValue}>{expoPushToken || 'Belum terdaftar'}</Text>
          {tokenMessage ? <Text style={styles.noteText}>{tokenMessage}</Text> : null}
        </View>
        <View style={styles.divider} />
        <View style={styles.infoBlock}>
          <Text style={styles.infoLabel}>Pendaftaran perangkat</Text>
          <Text style={styles.infoValue}>{serverRegistration}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoBlock}>
          <Text style={styles.infoLabel}>Notifikasi diterima (foreground)</Text>
          <Text style={styles.addressValue}>{lastNotification}</Text>
        </View>
        <TouchableOpacity
          style={styles.secondaryBtn}
          activeOpacity={0.85}
          onPress={handleRegisterNotification}
          accessibilityRole="button"
          accessibilityLabel="Daftarkan perangkat untuk notifikasi">
          <Text style={styles.secondaryBtnText}>Daftarkan Perangkat / Ambil Token</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryBtn}
          activeOpacity={0.85}
          onPress={handleSendTestNotification}
          accessibilityRole="button"
          accessibilityLabel="Kirim notifikasi uji">
          <Text style={styles.secondaryBtnText}>Kirim Notifikasi Contoh</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryBtn}
          activeOpacity={0.85}
          onPress={handleSendExpoPush}
          accessibilityRole="button"
          accessibilityLabel="Kirim notifikasi ke perangkat">
          <Text style={styles.secondaryBtnText}>Kirim Notifikasi ke Perangkat</Text>
        </TouchableOpacity>
        <Text style={styles.noteText}>
          Saat notifikasi ditekan, aplikasi membaca payload data.url lalu membuka
          halaman tujuan. Fitur ini hanya aktif di iOS/Android.
        </Text>
      </View>

      {/* ── Status Akun & Aplikasi ─────────────────────────────────────────── */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Status Akun & Aplikasi</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Peran Akun</Text>
          <View style={styles.accountRoleTag}>
            <Text style={styles.accountRoleTagText}>
              {sessionRole ? ROLE_LABELS[sessionRole] : 'Customer'}
            </Text>
          </View>
        </View>
        {isDemoPreviewing ? (
          <Text style={styles.noteText}>
            Sedang melihat sebagai {ROLE_LABELS[role ?? 'customer']} (pratinjau demo).
          </Text>
        ) : null}
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Status Akun</Text>
          <Text style={styles.accountActiveText}>✓ Aktif</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Versi Aplikasi</Text>
          <Text style={styles.appVersionText}>ACare Mobile v1.0.0</Text>
        </View>
      </View>

      {/* ── Fitur Teknis / bukti praktikum ─────────────────────────────────── */}
      <Text style={styles.groupLabel}>
        FITUR TEKNIS & BUKTI PRAKTIKUM
      </Text>
      <Text style={styles.noteText}>
        Bagian ini untuk demonstration/praktikum. Tidak mengubah pesanan Anda.
      </Text>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>API Terlindungi</Text>
        <Text style={styles.noteText}>
          GET /auth/me dikirim dengan token dari sesi. Tanpa token hasilnya 401.
          Logout menghapus token, lalu uji lagi untuk melihat 401.
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          activeOpacity={0.85}
          onPress={handleTestProtectedApi}
          disabled={protectedBusy}
          accessibilityRole="button"
          accessibilityLabel="Uji request ke API terlindungi">
          <Text style={styles.primaryBtnText}>
            {protectedBusy ? 'Menguji…' : 'Uji Request dengan Token'}
          </Text>
        </TouchableOpacity>
        {protectedResult ? (
          <Text style={styles.feedback}>{protectedResult}</Text>
        ) : null}
        <Text style={styles.noteText}>
          Tanpa EXPO_PUBLIC_API_URL, respons 200 adalah simulasi lokal yang tetap
          memeriksa token — bukan bukti server.
        </Text>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Status Koneksi</Text>
        <Text style={styles.noteText}>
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
        <Text style={styles.noteText}>
          Deteksi nyata memakai expo-network (mode uji: {simulationMode}).
        </Text>
        <TouchableOpacity
          style={styles.secondaryBtn}
          activeOpacity={0.85}
          onPress={handleRetryConnection}
          accessibilityRole="button"
          accessibilityLabel="Coba lagi memuat data">
          <Text style={styles.secondaryBtnText}>Coba Lagi (Muat Ulang Data)</Text>
        </TouchableOpacity>
        {networkMessage ? <Text style={styles.feedback}>{networkMessage}</Text> : null}
      </View>

      {/* ── Aksi: Keluar ───────────────────────────────────────────────────── */}
      <TouchableOpacity
        style={styles.switchRoleBtn}
        activeOpacity={0.85}
        onPress={handleLogout}
        accessibilityRole="button"
        accessibilityLabel="Keluar dari akun">
        <Text style={styles.switchRoleBtnIcon}>⏻</Text>
        <Text style={styles.switchRoleBtnText}>Keluar (Logout)</Text>
      </TouchableOpacity>

    </ScrollView>
  );
}

// ─── Stylesheet ───────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ACareColors.slate50,
  },
  content: {
    paddingHorizontal: 16,
    gap: 16,
  },

  // ── Header ──────────────────────────────────────────────────────────────────
  header: {
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: ACareColors.slate900,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    color: ACareColors.slate500,
    marginTop: 2,
  },
  groupLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: ACareColors.slate500,
    marginTop: 4,
  },

  // ── Profile Card ────────────────────────────────────────────────────────────
  profileCard: {
    backgroundColor: ACareColors.white,
    borderRadius: 16,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  avatarWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: ACareColors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: ACareColors.accent,
  },
  avatarText: {
    fontSize: 26,
    fontWeight: '800',
    color: ACareColors.primary,
  },
  profileTextWrap: {
    flex: 1,
    gap: 3,
  },
  profileName: {
    fontSize: 17,
    fontWeight: '800',
    color: ACareColors.slate900,
  },
  profileEmail: {
    fontSize: 12,
    color: ACareColors.slate500,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#F0F9FF',
    borderColor: '#BAE6FD',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    gap: 5,
    marginTop: 4,
  },
  roleBadgeDot: {
    fontSize: 8,
    color: ACareColors.primary,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: ACareColors.primaryDark,
  },

  // ── Stats Row ───────────────────────────────────────────────────────────────
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: ACareColors.white,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: ACareColors.slate900,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    color: ACareColors.slate500,
    fontWeight: '500',
  },

  // ── Section Card ────────────────────────────────────────────────────────────
  sectionCard: {
    backgroundColor: ACareColors.white,
    borderRadius: 16,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: ACareColors.slate900,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 12,
  },
  infoBlock: {
    paddingVertical: 6,
    gap: 4,
  },
  infoLabel: {
    fontSize: 13,
    color: ACareColors.slate500,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: ACareColors.slate900,
    flex: 1,
    textAlign: 'right',
  },
  addressValue: {
    fontSize: 13,
    fontWeight: '500',
    color: ACareColors.slate800,
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: ACareColors.slate100,
    marginVertical: 4,
  },
  accountRoleTag: {
    backgroundColor: ACareColors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  accountRoleTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: ACareColors.primary,
  },
  accountActiveText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#047857',
  },
  appVersionText: {
    fontSize: 12,
    color: ACareColors.slate500,
    fontWeight: '600',
  },
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  preferenceText: {
    flex: 1,
    gap: 3,
  },
  preferenceTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: ACareColors.slate800,
  },

  // ── Buttons & feedback ─────────────────────────────────────────────────────
  primaryBtn: {
    backgroundColor: ACareColors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: ACareColors.white,
    fontWeight: '700',
    fontSize: 13,
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: ACareColors.slate300,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: ACareColors.white,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: ACareColors.slate700,
  },
  dangerBtn: {
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
  },
  dangerBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#B91C1C',
  },
  disabledText: {
    color: ACareColors.slate400,
  },
  feedback: {
    fontSize: 12,
    color: ACareColors.primaryDark,
    lineHeight: 17,
  },
  noteText: {
    fontSize: 11,
    lineHeight: 16,
    color: ACareColors.slate500,
  },
  input: {
    borderWidth: 1,
    borderColor: ACareColors.slate300,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: ACareColors.slate900,
    backgroundColor: ACareColors.white,
  },

  // ── Logout ──────────────────────────────────────────────────────────────────
  switchRoleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: ACareColors.white,
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: ACareColors.primary,
  },
  switchRoleBtnIcon: {
    fontSize: 16,
    color: ACareColors.primary,
    fontWeight: '700',
  },
  switchRoleBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: ACareColors.primary,
  },
});
