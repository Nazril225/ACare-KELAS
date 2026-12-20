/**
 * Profile Screen — Halaman profil pelanggan ACare.
 *
 * Menampilkan:
 *  - Header Profil
 *  - Kartu profil utama: Avatar inisial, nama pelanggan, email, dan badge peran akun
 *  - Informasi kontak & alamat lengkap (Read-only)
 *  - Statistik ringkasan pesanan pelanggan (Total, Aktif, Selesai)
 *  - Informasi aplikasi & status akun
 *
 * Mengambil data riil dari ACareContext via useACare().currentUser dan useACare().orders.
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
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ACareColors } from '@/constants/theme';
import { useACare } from '@/context/acare-context';
import { registerPushToken } from '@/services/push-token-service';
import { UserRole } from '@/types/acare';

const BOTTOM_NAV_HEIGHT = 80;

const ROLE_LABELS: Record<UserRole, string> = {
  customer: 'Customer',
  admin: 'Admin',
  technician: 'Teknisi',
};

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const {
    currentUser,
    orders,
    role,
    sessionRole,
    isDemoPreviewing,
    logout,
    updateProfileName,
  } = useACare();
  const [permissionStatus, setPermissionStatus] = useState<string>('Belum dicek');
  const [expoPushToken, setExpoPushToken] = useState<string>('');
  const [tokenMessage, setTokenMessage] = useState<string>('');
  const [serverRegistration, setServerRegistration] = useState<string>(
    'Belum didaftarkan'
  );
  const [lastNotification, setLastNotification] = useState<string>('Belum ada notifikasi diterima.');
  const [draftName, setDraftName] = useState<string | null>(null);
  const profileNameInput = draftName ?? currentUser.name;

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
    Alert.alert('Tersimpan', 'Nama profil diperbarui (global state) dan disimpan lokal.');
  }

  // Task 03 (Week 11): dengarkan notifikasi saat app foreground.
  useEffect(() => {
    const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
      const { title, body, data } = notification.request.content;
      setLastNotification(
        `Judul: ${title ?? '-'}\nIsi: ${body ?? '-'}\nData: ${JSON.stringify(data ?? {})}`
      );
    });

    return () => {
      receivedSub.remove();
    };
  }, []);

  // Task 01 (Week 11): minta izin, buat channel Android, ambil Expo Push Token.
  async function handleRegisterNotification() {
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

      // Selesaikan Task 01: token benar-benar dikirim (atau dinyatakan simulasi).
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

  // Task 02 (Week 11): kirim notifikasi uji (payload title, body, data).
  async function handleSendTestNotification() {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Pengumuman ACare',
        body: 'Pesanan servis AC Anda sudah dikonfirmasi. Ketuk untuk lihat detail.',
        data: { url: '/(acare)/(tabs)/orders', source: 'week11-demo' },
      },
      trigger: null,
    });
    Alert.alert('Notifikasi dikirim', 'Notifikasi uji dijadwalkan/ditampilkan. Coba ketuk notifikasi untuk deep link.');
  }

  // Task 02 (Week 11): contoh fungsi kirim push ke Expo Push API (server -> provider).
  async function handleSendExpoPush() {
    if (!expoPushToken) {
      Alert.alert('Token belum ada', 'Jalankan Register Device dulu untuk mendapatkan Expo Push Token.');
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

  // Hitung ringkasan pesanan customer ini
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
        <Text style={styles.headerTitle}>Profil</Text>
        <Text style={styles.headerSubtitle}>Informasi akun & layanan ACare</Text>
      </View>

      {/* ── Kartu Profil Utama ──────────────────────────────────────────────── */}
      <View style={styles.profileCard}>
        <View style={styles.avatarWrap}>
          <Text style={styles.avatarText}>{firstLetter}</Text>
        </View>

        <View style={styles.profileTextWrap}>
          <Text style={styles.profileName}>{currentUser.name}</Text>
          <Text style={styles.profileEmail}>{currentUser.email}</Text>

          {/* Badge Role */}
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeDot}>●</Text>
            <Text style={styles.roleBadgeText}>
              Peran akun: {sessionRole ? ROLE_LABELS[sessionRole] : 'Customer'}
            </Text>
          </View>
        </View>
      </View>

      {/* ── Week 12: Global State + Persistence ─────────────────────────────── */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Profil Saya</Text>
        <Text style={styles.noteText}>
          Ubah nama lalu simpan. Nama ini dipakai lintas halaman (global state) dan dipulihkan saat app dibuka lagi.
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

      {/* ── Ringkasan Pesanan ───────────────────────────────────────────────── */}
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

      {/* ── Informasi Detail Customer ───────────────────────────────────────── */}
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

      {/* ── Week 11: Push Notification ───────────────────────────────────────── */}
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
          Saat notifikasi ditekan, aplikasi membaca payload data.url lalu membuka halaman tujuan.
        </Text>
      </View>

      {/* ── Informasi Akun & Aplikasi ───────────────────────────────────────── */}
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

      {/* ── Aksi: Logout ─────────────────────────────────────────────────────── */}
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
    marginBottom: 12,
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
  secondaryBtn: {
    marginTop: 10,
    backgroundColor: ACareColors.primaryLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: ACareColors.primaryDark,
  },
  noteText: {
    marginTop: 8,
    fontSize: 11,
    lineHeight: 16,
    color: ACareColors.slate500,
  },
  input: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: ACareColors.slate900,
    backgroundColor: ACareColors.slate50,
  },
});
