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
 * Tampilan: sapaan dalam panel biru muda yang sederhana, dengan daftar akun
 * contoh berisi ikon peran dan email. Hanya styling — alur login tidak diubah.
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
          { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 32 },
        ]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.heroPanel}>
          <Text style={styles.brand}>❄️ ACare</Text>
          <Text style={styles.title}>Masuk</Text>
          <Text style={styles.subtitle}>
            Masuk untuk mengelola layanan ACare.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Email</Text>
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

          <Text style={styles.label}>Kata Sandi</Text>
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
              <Text style={styles.submitText}>Masuk</Text>
            )}
          </TouchableOpacity>
        </View>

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
            Belum punya akun? Daftar sekarang
          </Text>
        </TouchableOpacity>

        <Text style={styles.footnote}>
          Mode demo — autentikasi lokal simulasi untuk kuliah, bukan keamanan
          produksi dan bukan otorisasi backend.
        </Text>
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
    paddingHorizontal: 24,
    gap: 20,
  },
  heroPanel: {
    backgroundColor: ACareColors.primaryLight,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 6,
  },
  brand: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: ACareColors.primaryDark,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: ACareColors.slate900,
  },
  subtitle: {
    fontSize: 13,
    color: ACareColors.slate600,
    lineHeight: 19,
  },

  card: {
    backgroundColor: ACareColors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    padding: 18,
    gap: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: ACareColors.slate600,
  },
  input: {
    borderWidth: 1.5,
    borderColor: ACareColors.slate300,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: ACareColors.slate900,
    backgroundColor: ACareColors.white,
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
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitText: {
    fontSize: 15,
    fontWeight: '800',
    color: ACareColors.white,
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

  footnote: {
    fontSize: 11,
    color: ACareColors.slate400,
    lineHeight: 16,
    textAlign: 'center',
  },
  registerLink: {
    alignSelf: 'center',
  },
  registerLinkText: {
    fontSize: 13,
    fontWeight: '800',
    color: ACareColors.primary,
  },
});
