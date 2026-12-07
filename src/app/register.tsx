/**
 * RegisterScreen — Layar registrasi pelanggan (Fase 5A lanjutan).
 *
 * Registrasi LOKAL SIMULASI untuk demonstrasi kuliah:
 *  - Akun baru selalu berperan `customer` (tidak ada input role).
 *  - Akun & profil pelanggan disimpan in-memory (mock) dan HILANG saat aplikasi
 *    dimulai ulang — tidak ada persistensi akun.
 *  - Sukses TIDAK membuat sesi; pengguna diarahkan kembali ke layar Masuk
 *    dengan email terisi dan pesan sukses (alur register → login → home).
 *
 * Password plaintext tidak pernah disimpan/dicatat; lapisan mock menyimpan
 * hanya salt + digest SHA-256 (lihat `services/mock/acare-auth-mock.ts`).
 */

import { useRouter } from 'expo-router';
import React, { useState } from 'react';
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

import { ACareColors } from '@/constants/theme';
import { useACare } from '@/context/acare-context';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

export default function RegisterScreen() {
  const { register } = useACare();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (submitting) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      setError('Nama lengkap wajib diisi.');
      return;
    }
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    if (!password) {
      setError('Kata sandi wajib diisi.');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`);
      return;
    }
    if (confirmPassword !== password) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const result = await register({
        name: cleanName,
        email: cleanEmail,
        password,
        confirmPassword,
        phone,
        address,
      });
      if (!result.ok) {
        setError(result.message);
        setSubmitting(false);
        return;
      }
      // Sukses: kembali ke layar Masuk dengan email terisi + pesan sukses.
      router.replace({
        pathname: '/login',
        params: { email: cleanEmail, registered: '1' },
      });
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
        <View style={styles.hero}>
          <Text style={styles.brand}>ACare</Text>
          <Text style={styles.title}>Daftar</Text>
          <Text style={styles.subtitle}>
            Buat akun pelanggan (simulasi lokal untuk demonstrasi kuliah).
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Nama Lengkap</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Nama lengkap Anda"
            placeholderTextColor={ACareColors.slate400}
            autoCapitalize="words"
            autoCorrect={false}
            editable={!submitting}
            accessibilityLabel="Nama lengkap"
          />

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
            placeholder={`Minimal ${MIN_PASSWORD_LENGTH} karakter`}
            placeholderTextColor={ACareColors.slate400}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="newPassword"
            editable={!submitting}
            accessibilityLabel="Kata sandi"
          />

          <Text style={styles.label}>Konfirmasi Kata Sandi</Text>
          <TextInput
            style={styles.input}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Ulangi kata sandi"
            placeholderTextColor={ACareColors.slate400}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="newPassword"
            editable={!submitting}
            onSubmitEditing={handleSubmit}
            accessibilityLabel="Konfirmasi kata sandi"
          />

          <Text style={styles.label}>Telepon (opsional)</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="0812-3456-7890"
            placeholderTextColor={ACareColors.slate400}
            keyboardType="phone-pad"
            autoCorrect={false}
            editable={!submitting}
            accessibilityLabel="Nomor telepon, opsional"
          />

          <Text style={styles.label}>Alamat (opsional)</Text>
          <TextInput
            style={styles.input}
            value={address}
            onChangeText={setAddress}
            placeholder="Alamat servis default"
            placeholderTextColor={ACareColors.slate400}
            autoCorrect={false}
            editable={!submitting}
            accessibilityLabel="Alamat, opsional"
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
            activeOpacity={0.85}
            onPress={handleSubmit}
            disabled={submitting}
            accessibilityRole="button"
            accessibilityLabel="Daftar akun">
            {submitting ? (
              <ActivityIndicator color={ACareColors.white} />
            ) : (
              <Text style={styles.submitText}>Daftar</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.footnote}>Sudah punya akun?</Text>
          <TouchableOpacity
            style={styles.linkRow}
            activeOpacity={0.7}
            onPress={() => router.replace('/login')}
            disabled={submitting}
            accessibilityRole="button"
            accessibilityLabel="Masuk ke akun">
            <Text style={styles.linkText}>Masuk</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.disclaimer}>
          Mode demo — akun baru disimpan di memori aplikasi dan hilang saat
          aplikasi dimulai ulang. Ini bukan keamanan produksi dan bukan
          otorisasi backend.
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
  hero: {
    gap: 6,
  },
  brand: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
    color: ACareColors.primary,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: ACareColors.slate900,
  },
  subtitle: {
    fontSize: 13,
    color: ACareColors.slate500,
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

  footnote: {
    fontSize: 13,
    color: ACareColors.slate600,
  },
  linkRow: {
    alignSelf: 'flex-start',
  },
  linkText: {
    fontSize: 14,
    fontWeight: '800',
    color: ACareColors.primary,
  },

  disclaimer: {
    fontSize: 11,
    color: ACareColors.slate400,
    lineHeight: 16,
    textAlign: 'center',
  },
});
