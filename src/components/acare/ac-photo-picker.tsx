/**
 * AC Photo Picker — komponen kamera bersama untuk memotret unit AC.
 *
 * Dipakai di:
 *  - alur pesan layanan customer (`booking.tsx`) sebagai bukti visual unit AC,
 *  - halaman `sensor-demo.tsx` sebagai demo Sensor Kamera Week 7.
 *
 * Logika diambil dari implementasi expo-camera yang sebelumnya tertanam di
 * `sensor-demo.tsx`: minta izin → preview → ambil foto → pratinjau/ambil ulang.
 * Foto disimpan sebagai URI lokal di perangkat (mock/demo), belum diunggah ke server.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

import { ACareColors } from '@/constants/theme';

interface AcPhotoPickerProps {
  /** URI foto saat ini. State dimiliki oleh pemanggil. */
  value?: string | null;
  /** Dipanggil setelah foto diambil atau dibuang. */
  onChange: (uri: string | null) => void;
  /** Label tombol ambil foto. */
  captureLabel?: string;
  /** Label tombol ambil ulang. */
  retakeLabel?: string;
  /** Catatan kejujuran yang tampil di bawah kontrol (opsional). */
  note?: string;
}

export default function AcPhotoPicker({
  value,
  onChange,
  captureLabel = 'Ambil Foto',
  retakeLabel = 'Ambil Ulang',
  note,
}: AcPhotoPickerProps) {
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [isTakingPhoto, setIsTakingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleRequestPermission = useCallback(async () => {
    setError(null);
    try {
      const result = await requestPermission();
      if (!result.granted) {
        setError(
          'Izin kamera ditolak. Aktifkan izin kamera di pengaturan perangkat untuk menggunakan fitur ini.'
        );
      }
    } catch (e) {
      console.log('[AcPhotoPicker] Camera permission error:', e);
      setError('Terjadi kesalahan saat meminta izin kamera.');
    }
  }, [requestPermission]);

  const handleTakePhoto = useCallback(async () => {
    if (isTakingPhoto) return;
    if (!permission?.granted) {
      setError('Izin kamera belum diberikan.');
      return;
    }
    if (!cameraRef.current) {
      setError('Kamera belum siap.');
      return;
    }
    setError(null);
    setIsTakingPhoto(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: false,
      });
      if (!mountedRef.current) return;
      if (photo?.uri) {
        onChange(photo.uri);
      } else {
        setError('Gagal mengambil foto. Silakan coba lagi.');
      }
    } catch (e) {
      console.log('[AcPhotoPicker] takePictureAsync error:', e);
      if (mountedRef.current) {
        setError('Terjadi kesalahan saat mengambil foto.');
      }
    } finally {
      if (mountedRef.current) {
        setIsTakingPhoto(false);
      }
    }
  }, [isTakingPhoto, onChange, permission?.granted]);

  const handleRetake = useCallback(() => {
    setError(null);
    onChange(null);
  }, [onChange]);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.card}>
        <Text style={styles.textSmall}>
          Pengambilan foto tersedia di aplikasi HP (Android/iOS). Di browser,
          fitur kamera tidak tersedia.
        </Text>
        {note ? <Text style={styles.textSmall}>{note}</Text> : null}
      </View>
    );
  }

  return (
    <View style={styles.card}>
      {permission === null ? (
        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color={ACareColors.primary} />
          <Text style={styles.textSmall}>Memeriksa izin kamera...</Text>
        </View>
      ) : permission.granted ? (
        <>
          {value ? (
            <View style={styles.photoContainer}>
              <Image
                source={{ uri: value }}
                style={styles.photoPreview}
                resizeMode="cover"
              />
            </View>
          ) : (
            <View style={styles.cameraPreviewContainer}>
              <CameraView
                ref={cameraRef}
                style={styles.cameraPreview}
                facing="back"
                onCameraReady={() => {
                  if (mountedRef.current) setCameraReady(true);
                }}
                onMountError={(e) => {
                  console.log('[AcPhotoPicker] Camera mount error:', e);
                  if (mountedRef.current) {
                    setError(
                      'Gagal memuat kamera. Perangkat mungkin tidak memiliki kamera atau API kamera tidak didukung.'
                    );
                  }
                }}
              />
              {!cameraReady ? (
                <View style={styles.cameraOverlay}>
                  <ActivityIndicator size="small" color={ACareColors.white} />
                  <Text style={styles.cameraOverlayText}>Menyiapkan kamera...</Text>
                </View>
              ) : null}
            </View>
          )}

          <TouchableOpacity
            style={[styles.button, value ? styles.buttonSecondary : styles.buttonPrimary]}
            onPress={value ? handleRetake : handleTakePhoto}
            disabled={isTakingPhoto}
            activeOpacity={0.8}>
            {isTakingPhoto ? (
              <View style={styles.buttonRow}>
                <ActivityIndicator size="small" color={ACareColors.white} />
                <Text style={styles.buttonText}>Mengambil foto...</Text>
              </View>
            ) : (
              <Text style={styles.buttonText}>{value ? retakeLabel : captureLabel}</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.textSmall}>
            Status: {isTakingPhoto ? 'Sedang mengambil foto' : value ? 'Foto berhasil diambil' : cameraReady ? 'Kamera siap' : 'Menunggu kamera siap'}
          </Text>
        </>
      ) : (
        <>
          <Text style={styles.textSmall}>
            Izin kamera diperlukan untuk memotret unit AC.
          </Text>
          <TouchableOpacity
            style={[styles.button, styles.buttonPrimary]}
            onPress={handleRequestPermission}
            activeOpacity={0.8}>
            <Text style={styles.buttonText}>Minta Izin Kamera</Text>
          </TouchableOpacity>
          {permission.canAskAgain === false ? (
            <Text style={styles.textSmall}>
              Izin tidak dapat diminta lagi dari aplikasi. Buka Pengaturan
              perangkat untuk mengaktifkan izin kamera.
            </Text>
          ) : null}
        </>
      )}

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{error}</Text>
        </View>
      ) : null}

      {note ? <Text style={styles.textSmall}>{note}</Text> : null}
      <Text style={styles.textSmall}>
        Catatan: dukungan kamera bergantung perangkat. Beberapa emulator tidak
        memiliki kamera fisik.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cameraPreviewContainer: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: ACareColors.slate900,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraPreview: {
    width: '100%',
    height: '100%',
  },
  cameraOverlay: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  cameraOverlayText: {
    color: ACareColors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  photoContainer: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: ACareColors.slate100,
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  button: {
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonPrimary: {
    backgroundColor: ACareColors.primary,
  },
  buttonSecondary: {
    backgroundColor: ACareColors.slate700,
  },
  buttonText: {
    color: ACareColors.white,
    fontWeight: '800',
    fontSize: 13,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: 10,
  },
  errorBannerText: {
    fontSize: 12,
    color: '#991B1B',
    fontWeight: '700',
  },
  textSmall: {
    fontSize: 12,
    color: ACareColors.slate600,
    lineHeight: 17,
  },
});
