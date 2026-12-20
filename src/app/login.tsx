/**
 * LoginScreen — Layar masuk (Fase 5A, Auth Core).
 *
 * Autentikasi LOKAL SIMULASI untuk demonstrasi kuliah:
 *  - Verifikasi kredensial berjalan in-process (`authService` → mock).
 *  - Bukan keamanan produksi, bukan pengganti otorisasi backend.
 *  - Sesi disimpan di SecureStore (native) / memori (web).
 *
 * Kejujuran desain:
 *  - Password plaintext TIDAK ditanam di bundle manapun; yang disimpan hanya
 *    digest + salt (lihat `constants/auth-demo.ts`). Nilai plaintext password
 *    demo didokumentasikan di README (sengaja bukan rahasia untuk kelas).
 *  - Setelah login sukses, tidak perlu navigasi manual — guard `Stack.Protected`
 *    pada layout root otomatis memindahkan ke area peran sesi.
 *
 * Tampilan: hero bersih dengan aksen merek, kartu form yang lebih lapang, dan
 * daftar akun contoh yang mudah diketuk. Hanya styling — alur login tidak diubah.
 */

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DEMO_ACCOUNT_RECORDS } from '@/constants/auth-demo';
import { ACareColors } from '@/constants/theme';
import { useACare } from '@/context/acare-context';
import { UserRole } from '@/types/acare';

type IconName = ComponentProps<typeof Ionicons>['name'];

const ROLE_LABELS: Record<UserRole, string> = {
  customer: 'Customer',
  admin: 'Admin',
  technician: 'Teknisi',
};

const ROLE_ICONS: Record<UserRole, IconName> = {
  customer: 'person-outline',
  admin: 'shield-outline',
  technician: 'construct-outline',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const { login } = useACare();
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; registered?: string }>();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState(
    typeof params.email === 'string' ? params.email : ''
  );
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [persistWarning, setPersistWarning] = useState(false);

  const registrationSuccess =
    params.registered === '1'
      ? 'Akun berhasil dibuat. Silakan masuk dengan akun Anda.'
      : null;

  async function handleSubmit() {
    if (submitting) return;

    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    if (!password) {
      setError('Kata sandi wajib diisi.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const result = await login({ email: cleanEmail, password });
      if (!result.ok) {
        setError(result.message);
        setSubmitting(false);
        return;
      }
      setPersistWarning(!result.persisted);
      // Sukses: guard layout otomatis memindahkan layar; state tidak di-reset.
    } catch {
      setError('Terjadi kesalahan tak terduga. Coba lagi.');
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top, paddingBottom: insets.bottom + 32 },
        ]}
        keyboardShouldPersistTaps="handled">
        {/* ── Hero merek ─────────────────────────────────────────────────────── */}
        <View style={styles.heroPanel}>
          <View
            style={styles.heroOrbOne}
            importantForAccessibility="no-hide-descendants"
          />
          <View
            style={styles.heroOrbTwo}
            importantForAccessibility="no-hide-descendants"
          />
          <View style={styles.heroInner}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoEmoji}>❄️</Text>
            </View>
            <Text style={styles.brand}>ACARE · SERVIS AC</Text>
            <Text style={styles.title}>Selamat datang kembali</Text>
            <Text style={styles.subtitle}>
              Masuk untuk memesan layanan AC, memantau teknisi, dan menyimpan
              semua pesanan Anda di satu tempat.
            </Text>
            <View style={styles.heroHighlights}>
              <View style={styles.highlightChip}>
                <Ionicons name="flash-outline" size={13} color={ACareColors.white} />
                <Text style={styles.highlightText}>Pesan cepat</Text>
              </View>
              <View style={styles.highlightChip}>
                <Ionicons name="location-outline" size={13} color={ACareColors.white} />
                <Text style={styles.highlightText}>Pantau teknisi</Text>
              </View>
              <View style={styles.highlightChip}>
                <Ionicons name="camera-outline" size={13} color={ACareColors.white} />
                <Text style={styles.highlightText}>Foto AC</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.body}>
          {/* ── Form masuk ───────────────────────────────────────────────────── */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Masuk ke akun Anda</Text>
              <Text style={styles.cardSubtitle}>
                Gunakan email dan kata sandi yang sudah terdaftar.
              </Text>
            </View>

            <Text style={styles.label}>Email</Text>
            <View style={styles.inputWrap}>
              <Ionicons
                name="mail-outline"
                size={17}
                color={ACareColors.slate400}
              />
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="nama@perusahaan.com"
                placeholderTextColor={ACareColors.slate400}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoComplete="email"
                textContentType="emailAddress"
                editable={!submitting}
                accessibilityLabel="Alamat email"
              />
            </View>

            <Text style={styles.label}>Kata Sandi</Text>
            <View style={styles.inputWrap}>
              <Ionicons
                name="lock-closed-outline"
                size={17}
                color={ACareColors.slate400}
              />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={ACareColors.slate400}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="password"
                editable={!submitting}
                onSubmitEditing={handleSubmit}
                accessibilityLabel="Kata sandi"
              />
            </View>

            {registrationSuccess ? (
              <Text style={styles.successText}>{registrationSuccess}</Text>
            ) : null}
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {persistWarning ? (
              <Text style={styles.warningText}>
                Login berhasil, tetapi sesi tidak dapat disimpan di perangkat ini
                (akan hilang saat aplikasi ditutup).
              </Text>
            ) : null}

            <TouchableOpacity
              style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
              activeOpacity={0.85}
              onPress={handleSubmit}
              disabled={submitting}
              accessibilityRole="button"
              accessibilityLabel="Masuk">
              {submitting ? (
                <ActivityIndicator color={ACareColors.white} />
              ) : (
                <View style={styles.submitRow}>
                  <Text style={styles.submitText}>Masuk</Text>
                  <Ionicons
                    name="arrow-forward"
                    size={17}
                    color={ACareColors.white}
                  />
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* ── Akun contoh ─────────────────────────────────────────────────── */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardHeaderText}>
                <Text style={styles.cardTitle}>Akun Contoh</Text>
                <Text style={styles.demoHint}>
                  Ketuk untuk mengisi email otomatis. Password demo berlaku untuk
                  semua akun — lihat README (sengaja tidak disimpan sebagai
                  plaintext di aplikasi).
                </Text>
              </View>
              <Ionicons name="people-outline" size={18} color={ACareColors.primary} />
            </View>
            {DEMO_ACCOUNT_RECORDS.map((account) => (
              <TouchableOpacity
                key={account.id}
                style={styles.demoRow}
                activeOpacity={0.7}
                onPress={() => setEmail(account.email)}
                accessibilityRole="button"
                accessibilityLabel={`Isi email ${account.email}`}>
                <View style={styles.demoIcon}>
                  <Ionicons
                    name={ROLE_ICONS[account.role]}
                    size={16}
                    color={ACareColors.primaryDark}
                  />
                </View>
                <View style={styles.demoText}>
                  <Text style={styles.demoRole}>{ROLE_LABELS[account.role]}</Text>
                  <Text style={styles.demoEmail}>{account.email}</Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={ACareColors.slate400}
                />
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={styles.registerLink}
            activeOpacity={0.7}
            onPress={() => router.push('/register')}
            disabled={submitting}
            accessibilityRole="button"
            accessibilityLabel="Daftar akun baru">
            <Text style={styles.registerLinkText}>
              Belum punya akun?{' '}
              <Text style={styles.registerLinkStrong}>Daftar sekarang</Text>
            </Text>
          </TouchableOpacity>

          <Text style={styles.footnote}>
            Mode demo — autentikasi lokal simulasi untuk kuliah, bukan keamanan
            produksi dan bukan otorisasi backend.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: ACareColors.slate50,
  },
  content: {
    flexGrow: 1,
  },

  // ── Hero ────────────────────────────────────────────────────────────────────
  heroPanel: {
    backgroundColor: ACareColors.primaryDark,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    paddingTop: 28,
    paddingBottom: 30,
    overflow: 'hidden',
  },
  heroOrbOne: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    top: -70,
    right: -50,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  heroOrbTwo: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    bottom: -40,
    left: -30,
    backgroundColor: 'rgba(56,189,248,0.18)',
  },
  heroInner: {
    paddingHorizontal: 24,
    gap: 6,
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  logoEmoji: {
    fontSize: 22,
  },
  brand: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: 'rgba(255,255,255,0.85)',
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: ACareColors.white,
  },
  subtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.82)',
    lineHeight: 19,
    marginTop: 2,
  },
  heroHighlights: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  highlightChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  highlightText: {
    fontSize: 11,
    fontWeight: '700',
    color: ACareColors.white,
  },

  // ── Kartu ──────────────────────────────────────────────────────────────────
  body: {
    paddingHorizontal: 24,
    paddingTop: 22,
    gap: 16,
  },
  card: {
    backgroundColor: ACareColors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: ACareColors.slate100,
    padding: 18,
    gap: 10,
    shadowColor: ACareColors.slate900,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 3,
  },
  cardHeader: {
    gap: 4,
    marginBottom: 4,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 2,
  },
  cardHeaderText: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: ACareColors.slate900,
  },
  cardSubtitle: {
    fontSize: 12,
    color: ACareColors.slate500,
    lineHeight: 17,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: ACareColors.slate600,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderColor: ACareColors.slate200,
    borderRadius: 14,
    backgroundColor: ACareColors.slate50,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: ACareColors.slate900,
    paddingVertical: 10,
  },
  errorText: {
    fontSize: 12,
    color: '#B91C1C',
    lineHeight: 17,
  },
  successText: {
    fontSize: 12,
    color: '#047857',
    lineHeight: 17,
  },
  warningText: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 17,
  },
  submitBtn: {
    marginTop: 4,
    backgroundColor: ACareColors.primary,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    shadowColor: ACareColors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  submitText: {
    fontSize: 15,
    fontWeight: '800',
    color: ACareColors.white,
  },

  // ── Akun contoh ────────────────────────────────────────────────────────────
  demoHint: {
    fontSize: 11,
    color: ACareColors.slate500,
    lineHeight: 16,
  },
  demoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: ACareColors.slate100,
    paddingTop: 10,
    paddingBottom: 2,
  },
  demoIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: ACareColors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoText: {
    flex: 1,
    gap: 2,
  },
  demoRole: {
    fontSize: 12,
    fontWeight: '800',
    color: ACareColors.slate600,
  },
  demoEmail: {
    fontSize: 12,
    fontWeight: '600',
    color: ACareColors.primaryDark,
  },

  // ── Footer ─────────────────────────────────────────────────────────────────
  registerLink: {
    alignSelf: 'center',
    paddingVertical: 4,
  },
  registerLinkText: {
    fontSize: 13,
    color: ACareColors.slate500,
  },
  registerLinkStrong: {
    fontSize: 13,
    fontWeight: '800',
    color: ACareColors.primary,
  },
  footnote: {
    fontSize: 11,
    color: ACareColors.slate400,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 2,
  },
});
