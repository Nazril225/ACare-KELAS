/**
 * RequestState — Komponen bersama untuk status permintaan (loading/error/offline).
 * Digunakan untuk menampilkan kondisi kegagalan simulasi jaringan dan tombol retry.
 */

import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { ACareColors } from '@/constants/theme';

interface RequestStateProps {
  /** Tampilkan status loading. */
  loading?: boolean;
  /** Pesan error/kegagalan. */
  errorMessage?: string | null;
  /** Kode error untuk konteks (opsional). */
  errorCode?: string | null;
  /** Tampilkan sebagai offline (status: 0 / NETWORK_ERROR). */
  isOffline?: boolean;
  /** Tampilkan sebagai server error. */
  isServerError?: boolean;
  /** Callback untuk mencoba ulang. */
  onRetry?: () => void;
  /** Label tombol retry. */
  retryLabel?: string;
  /** Pesan stale data (informasi tambahan). */
  staleMessage?: string | null;
}

export function RequestState({
  loading,
  errorMessage,
  errorCode,
  isOffline,
  isServerError,
  onRetry,
  retryLabel = 'Coba Lagi',
  staleMessage,
}: RequestStateProps) {
  if (loading && !errorMessage) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Memuat data...</Text>
      </View>
    );
  }

  if (!errorMessage && !staleMessage) {
    return null;
  }

  // Task Week 14: klasifikasi error dibuat lebih lengkap agar pesan yang
  // ditampilkan tetap aman dan pengguna tahu langkah pemulihannya (retry).
  const code = errorCode ?? '';
  const offline =
    isOffline ||
    code === 'NETWORK_ERROR' ||
    code === 'TIMEOUT' ||
    errorMessage?.toLowerCase().includes('jaringan') ||
    errorMessage?.toLowerCase().includes('koneksi');
  const invalid = code === 'VALIDATION_ERROR' || code === 'NOT_FOUND';
  const sessionExpired = code === 'UNAUTHORIZED';
  const serverErr =
    isServerError || code === 'SERVER_ERROR' || code === 'CONFLICT';

  let title = 'Terjadi kesalahan';
  if (offline) {
    title = 'Tidak ada koneksi';
  } else if (invalid) {
    title = 'Data belum dapat ditampilkan';
  } else if (sessionExpired) {
    title = 'Sesi berakhir';
  } else if (serverErr) {
    title = 'Gagal memuat data';
  }

  return (
    <View style={[styles.container, styles.card]}>
      <Text style={styles.title}>{title}</Text>
      {errorMessage ? <Text style={styles.message}>{errorMessage}</Text> : null}
      {staleMessage ? <Text style={styles.stale}>{staleMessage}</Text> : null}
      {onRetry ? (
        <TouchableOpacity style={styles.retryBtn} onPress={onRetry} activeOpacity={0.8}>
          <Text style={styles.retryText}>{retryLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    marginHorizontal: 16,
    marginVertical: 8,
    backgroundColor: ACareColors.slate50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    gap: 6,
  },
  loadingText: {
    color: ACareColors.slate500,
    fontSize: 13,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: ACareColors.slate900,
  },
  message: {
    fontSize: 12,
    color: ACareColors.slate600,
    textAlign: 'center',
  },
  stale: {
    fontSize: 11,
    color: ACareColors.slate500,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: ACareColors.primary,
    borderRadius: 10,
  },
  retryText: {
    color: ACareColors.white,
    fontWeight: '700',
    fontSize: 13,
  },
});
