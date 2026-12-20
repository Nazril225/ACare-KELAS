/**
 * AccountMenuButton — Tombol akun (avatar) dengan menu demo "Ganti Peran" + Logout.
 *
 * Fase 5A:
 *  - "Ganti Peran" kini adalah PRATINJAU DEMO (bukan login): memanggil
 *    `setDemoViewRole(...)` dari ACareContext. Pratinjau teknisi selalu memakai
 *    identitas `tech-1` (keputusan Fase 5A), sehingga tidak ada lagi langkah
 *    pemilihan teknisi.
 *  - Ditampilkan hanya bila `demoMode` aktif (`DEMO_MODE`).
 *  - Pratinjau lintas peran hanya untuk akun admin; customer/teknisi hanya
 *    mendapat opsi peran sesinya sendiri.
 *  - Baris "Kembali ke peran akun" mereset pratinjau (`setDemoViewRole(null)`).
 *  - Baris "Keluar" memanggil `logout()`.
 *
 * Menggunakan `Modal` bawaan React Native sehingga tanpa dependency baru.
 */

import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { ACareColors } from '@/constants/theme';
import { useACare } from '@/context/acare-context';
import { useNetworkStatus } from '@/hooks/use-network-status';
import { UserRole } from '@/types/acare';

interface AccountMenuButtonProps {
  /** Huruf awal yang ditampilkan di dalam avatar. */
  initial: string;
  /** Ukuran avatar (default 44). */
  size?: number;
  /** Label aksesibilitas tombol. */
  accessibilityLabel?: string;
}

interface RoleOption {
  role: UserRole;
  icon: string;
  label: string;
  description: string;
}

const ROLE_LABELS: Record<UserRole, string> = {
  customer: 'Customer',
  admin: 'Admin',
  technician: 'Teknisi',
};

const ROLE_OPTIONS: RoleOption[] = [
  {
    role: 'customer',
    icon: '👤',
    label: 'Lihat sebagai Customer',
    description: 'Pratinjau area layanan pelanggan',
  },
  {
    role: 'admin',
    icon: '🛡️',
    label: 'Lihat sebagai Admin',
    description: 'Pratinjau dashboard operasional',
  },
  {
    role: 'technician',
    icon: '👷',
    label: 'Lihat sebagai Teknisi',
    description: 'Pratinjau area lapangan (tech-1)',
  },
];

export function AccountMenuButton({
  initial,
  size = 44,
  accessibilityLabel = 'Menu akun dan peran',
}: AccountMenuButtonProps) {
  const {
    role,
    sessionRole,
    demoMode,
    isDemoPreviewing,
    setDemoViewRole,
    logout,
    simulationMode,
    setSimulationMode,
    refresh,
  } = useACare();
  const [open, setOpen] = useState(false);
  const network = useNetworkStatus();

  // Admin boleh pratinjau semua peran; akun lain hanya perannya sendiri.
  const visibleRoleOptions =
    sessionRole === 'admin'
      ? ROLE_OPTIONS
      : ROLE_OPTIONS.filter((option) => option.role === sessionRole);

  function pickDemoRole(nextRole: UserRole) {
    if (sessionRole !== 'admin' && nextRole !== sessionRole) return;
    setDemoViewRole(nextRole);
    setOpen(false);
  }

  function resetDemoRole() {
    setDemoViewRole(null);
    setOpen(false);
  }

  async function handleLogout() {
    setOpen(false);
    await logout();
  }

  const dynamicAvatar = {
    width: size,
    height: size,
    borderRadius: size / 2,
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.avatar, dynamicAvatar]}
        activeOpacity={0.8}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}>
        <Text style={styles.avatarInitial}>{initial}</Text>
      </TouchableOpacity>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.sheetHandle} />

            {isDemoPreviewing ? (
              <View style={styles.previewNotice}>
                <Text style={styles.previewNoticeText}>
                  Anda sedang melihat area sebagai{' '}
                  <Text style={styles.previewNoticeStrong}>
                    {ROLE_LABELS[role ?? 'customer']}
                  </Text>{' '}
                  (pratinjau demo, bukan login/otorisasi).
                </Text>
              </View>
            ) : null}

            <Text style={styles.sheetTitle}>Ganti Tampilan Peran</Text>
            <Text style={styles.sheetSubtitle}>
              Mengganti tampilan area untuk presentasi. Bukan login, bukan
              otorisasi; perubahan hanya pada data mock.
            </Text>

            {demoMode ? (
              <>
                {visibleRoleOptions.map((option) => {
                  const isActive = role === option.role;
                  return (
                    <TouchableOpacity
                      key={option.role}
                      style={[
                        styles.optionRow,
                        isActive && styles.optionRowActive,
                      ]}
                      activeOpacity={0.8}
                      onPress={() => pickDemoRole(option.role)}
                      accessibilityRole="button"
                      accessibilityLabel={option.label}>
                      <View style={styles.optionIconWrap}>
                        <Text style={styles.optionIcon}>{option.icon}</Text>
                      </View>

                      <View style={styles.optionTextWrap}>
                        <Text style={styles.optionLabel}>{option.label}</Text>
                        <Text style={styles.optionDescription}>
                          {option.description}
                        </Text>
                      </View>

                      {isActive ? (
                        <Text style={styles.optionCheck}>✓</Text>
                      ) : (
                        <Text style={styles.optionChevron}>›</Text>
                      )}
                    </TouchableOpacity>
                  );
                })}

                <View style={styles.divider} />
                <Text style={styles.sheetTitle}>Uji Koneksi</Text>
                <Text style={styles.sheetSubtitle}>
                  Uji skenario gagal tanpa HTTP nyata. Logout akan mereset ke Online.
                </Text>
                <Text style={styles.sheetSubtitle}>
                  Koneksi perangkat (expo-network):{' '}
                  {!network.ready
                    ? 'membaca…'
                    : network.isConnected &&
                        network.isInternetReachable !== false
                      ? `online${network.type ? ` · ${network.type}` : ''}`
                      : 'offline'}
                </Text>

                {(['online', 'offline', 'server-error'] as const).map((mode) => {
                  const isActive = simulationMode === mode;
                  const labels: Record<string, string> = {
                    online: 'Online (Normal)',
                    offline: 'Offline (Tidak ada koneksi)',
                    'server-error': 'Server Error (500)',
                  };
                  return (
                    <TouchableOpacity
                      key={mode}
                      style={[
                        styles.optionRow,
                        isActive && styles.optionRowActive,
                      ]}
                      activeOpacity={0.8}
                      onPress={() => {
                        setSimulationMode(mode);
                        setOpen(false);
                        // Langsung jalankan ulang sinkronisasi agar kondisi
                        // mode terbaru terlihat pada layar data.
                        void refresh();
                      }}
                      accessibilityRole="button">
                      <View style={styles.optionIconWrap}>
                        <Text style={styles.optionIcon}>
                          {mode === 'online' ? '✅' : mode === 'offline' ? '📡' : '⚠️'}
                        </Text>
                      </View>
                      <View style={styles.optionTextWrap}>
                        <Text style={styles.optionLabel}>{labels[mode]}</Text>
                        <Text style={styles.optionDescription}>
                          {mode === 'online'
                            ? 'Semua operasi berjalan normal'
                            : mode === 'offline'
                            ? 'Mensimulasikan NETWORK_ERROR (status 0)'
                            : 'Mensimulasikan SERVER_ERROR (500)'}
                        </Text>
                      </View>
                      {isActive ? <Text style={styles.optionCheck}>✓</Text> : <Text style={styles.optionChevron}>›</Text>}
                    </TouchableOpacity>
                  );
                })}
              </>
            ) : (
              <Text style={styles.demoOffText}>
                {'Fitur demo "Ganti Peran" saat ini nonaktif (DEMO_MODE=false).'}
              </Text>
            )}

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.switchRoleRow}
              activeOpacity={0.7}
              onPress={resetDemoRole}
              accessibilityRole="button"
              accessibilityLabel="Kembali ke peran akun">
              <Text style={styles.switchRoleText}>
                ⇄  Kembali ke peran akun (
                {sessionRole ? ROLE_LABELS[sessionRole] : 'belum login'})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.logoutRow}
              activeOpacity={0.7}
              onPress={handleLogout}
              accessibilityRole="button"
              accessibilityLabel="Keluar dari akun">
              <Text style={styles.logoutText}>Keluar (Logout)</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelBtn}
              activeOpacity={0.7}
              onPress={() => setOpen(false)}
              accessibilityRole="button"
              accessibilityLabel="Tutup menu akun">
              <Text style={styles.cancelBtnText}>Batal</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  // ── Avatar ──────────────────────────────────────────────────────────────────
  avatar: {
    backgroundColor: ACareColors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: ACareColors.accent,
  },
  avatarInitial: {
    fontSize: 18,
    fontWeight: '700',
    color: ACareColors.primary,
  },

  // ── Modal / Sheet ────────────────────────────────────────────────────────────
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: ACareColors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 10,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: ACareColors.slate200,
    marginBottom: 8,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: ACareColors.slate900,
  },
  sheetSubtitle: {
    fontSize: 12,
    color: ACareColors.slate500,
    lineHeight: 17,
    marginBottom: 4,
  },

  // ── Notice pratinjau demo ────────────────────────────────────────────────────
  previewNotice: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  previewNoticeText: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 17,
  },
  previewNoticeStrong: {
    fontWeight: '800',
    color: '#78350F',
  },

  // ── Role Option ──────────────────────────────────────────────────────────────
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: ACareColors.slate200,
    backgroundColor: ACareColors.slate50,
  },
  optionRowActive: {
    borderColor: ACareColors.primary,
    backgroundColor: '#F0F9FF',
  },
  optionIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: ACareColors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionIcon: {
    fontSize: 20,
  },
  optionTextWrap: {
    flex: 1,
    gap: 2,
  },
  optionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: ACareColors.slate900,
  },
  optionDescription: {
    fontSize: 11,
    color: ACareColors.slate500,
  },
  optionCheck: {
    fontSize: 18,
    fontWeight: '800',
    color: ACareColors.primary,
  },
  optionChevron: {
    fontSize: 22,
    color: ACareColors.slate300,
    fontWeight: '700',
  },
  demoOffText: {
    fontSize: 12,
    color: ACareColors.slate500,
  },

  // ── Divider & Switch Role ────────────────────────────────────────────────────
  divider: {
    height: 1,
    backgroundColor: ACareColors.slate100,
    marginVertical: 4,
  },
  switchRoleRow: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: ACareColors.primary,
    backgroundColor: ACareColors.white,
  },
  switchRoleText: {
    fontSize: 13,
    fontWeight: '700',
    color: ACareColors.primary,
  },

  // ── Logout ───────────────────────────────────────────────────────────────────
  logoutRow: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#B91C1C',
  },

  // ── Cancel ───────────────────────────────────────────────────────────────────
  cancelBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: ACareColors.slate500,
  },
});