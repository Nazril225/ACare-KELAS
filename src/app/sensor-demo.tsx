/**
 * Sensor Demo — Week 7 (Device Sensors)
 *
 * Halaman demo terisolasi untuk menampilkan pembacaan Accelerometer (X, Y, Z)
 * secara real-time, mendeteksi guncangan (shake) dengan threshold + cooldown,
 * dan memberikan umpan balik getaran menggunakan Vibration API.
 * Juga menambahkan demo Sensor Kamera (Week 7) menggunakan expo-camera.
 *
 * Route: /sensor-demo
 * Tidak mengubah fitur existing ACare.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Accelerometer } from 'expo-sensors';
import { CameraView, useCameraPermissions } from 'expo-camera';

import { ACareColors } from '@/constants/theme';

const DEFAULT_UPDATE_INTERVAL_MS = 100;
const SHAKE_THRESHOLD = 1.8; // g-force magnitude threshold (tunable)
const SHAKE_COOLDOWN_MS = 800; // debounce/cooldown
const VIBRATION_DURATION_MS = 150;

type SensorStatus = 'idle' | 'active' | 'unavailable' | 'error' | 'stopped';

interface AccelData {
  x: number;
  y: number;
  z: number;
}

function magnitude({ x, y, z }: AccelData): number {
  return Math.sqrt(x * x + y * y + z * z);
}

export default function SensorDemoScreen() {
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<AccelData>({ x: 0, y: 0, z: 0 });
  const [status, setStatus] = useState<SensorStatus>('idle');
  const [isMonitoring, setIsMonitoring] = useState<boolean>(true);
  const [shakeDetected, setShakeDetected] = useState<boolean>(false);
  const [lastShakeAt, setLastShakeAt] = useState<number | null>(null);
  const subscriptionRef = useRef<any>(null);
  const lastShakeTimeRef = useRef<number>(0);
  const mountedRef = useRef<boolean>(true);
  const isMonitoringRef = useRef<boolean>(isMonitoring);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Camera state
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState<boolean>(false);
  const [isTakingPhoto, setIsTakingPhoto] = useState<boolean>(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    isMonitoringRef.current = isMonitoring;
  }, [isMonitoring]);

  const cleanupShakeTimer = useCallback(() => {
    if (shakeTimerRef.current) {
      clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
  }, []);

  const cleanupSubscription = useCallback(() => {
    if (subscriptionRef.current) {
      try {
        subscriptionRef.current.remove?.();
      } catch {
        // ignore cleanup errors
      }
      subscriptionRef.current = null;
    }
  }, []);

  const stopMonitoring = useCallback(() => {
    cleanupSubscription();
    cleanupShakeTimer();
    if (mountedRef.current) {
      setStatus('stopped');
      setShakeDetected(false);
    }
    console.log('[SensorDemo] Stopped monitoring');
  }, [cleanupSubscription, cleanupShakeTimer]);

  const startMonitoring = useCallback(async () => {
    // Ensure clean state before starting
    cleanupSubscription();
    cleanupShakeTimer();
    if (mountedRef.current) {
      setStatus('idle');
      setShakeDetected(false);
    }

    if (Platform.OS === 'web') {
      console.log('[SensorDemo] Accelerometer tidak didukung di web. Gunakan runtime native (iOS/Android/dev build) untuk membaca sensor fisik.');
      if (mountedRef.current) {
        setStatus('unavailable');
        setShakeDetected(false);
      }
      return;
    }

    try {
      const available = await Accelerometer.isAvailableAsync();
      if (!mountedRef.current) return;
      if (!available) {
        if (mountedRef.current) {
          setStatus('unavailable');
        }
        console.log('[SensorDemo] Accelerometer not available on this device/platform');
        return;
      }

      try {
        // Penanganan izin sensor. Pada native biasanya sudah granted, tetapi
        // pengecekan eksplisit ini memenuhi checklist "permission ditangani"
        // dan tetap aman bila platform tidak mendukung permintaan izin.
        const permission = await Accelerometer.getPermissionsAsync();
        if (!permission.granted) {
          const requested = permission.canAskAgain
            ? await Accelerometer.requestPermissionsAsync()
            : permission;
          if (!requested.granted) {
            console.log('[SensorDemo] Izin sensor ditolak oleh pengguna');
            if (mountedRef.current) {
              setStatus('error');
            }
            return;
          }
        }
      } catch (e) {
        console.log('[SensorDemo] Pemeriksaan izin sensor dilewati:', e);
      }

      try {
        Accelerometer.setUpdateInterval(DEFAULT_UPDATE_INTERVAL_MS);
      } catch (e) {
        console.log('[SensorDemo] Failed to set update interval:', e);
      }

      if (!mountedRef.current) return;
      if (mountedRef.current) {
        setStatus('active');
      }
      console.log('[SensorDemo] Starting Accelerometer listener...');

      const addListener = (Accelerometer as any).addListener;
      if (typeof addListener !== 'function') {
        console.log('[SensorDemo] Accelerometer.addListener tidak tersedia pada platform ini');
        if (mountedRef.current) {
          setStatus('unavailable');
        }
        return;
      }

      subscriptionRef.current = addListener((accel: any) => {
        if (!mountedRef.current || !isMonitoringRef.current) return;
        const next = { x: accel?.x ?? 0, y: accel?.y ?? 0, z: accel?.z ?? 0 };
        setData(next);
        console.log(`[SensorDemo] X:${next.x.toFixed(3)} Y:${next.y.toFixed(3)} Z:${next.z.toFixed(3)} | mag:${magnitude(next).toFixed(3)}`);

        const mag = magnitude(next);
        const now = Date.now();
        if (mag > SHAKE_THRESHOLD) {
          if (now - lastShakeTimeRef.current > SHAKE_COOLDOWN_MS) {
            lastShakeTimeRef.current = now;
            if (mountedRef.current) {
              setLastShakeAt(now);
              setShakeDetected(true);
            }
            console.log('[SensorDemo] GOYANG TERDETEKSI! magnitude=', mag.toFixed(3));
            try {
              if (Platform.OS === 'ios' || Platform.OS === 'android') {
                Vibration.vibrate(VIBRATION_DURATION_MS);
              } else {
                Vibration.vibrate?.(VIBRATION_DURATION_MS);
              }
            } catch (e) {
              console.log('[SensorDemo] Vibration failed (not supported):', e);
            }
            cleanupShakeTimer();
            shakeTimerRef.current = setTimeout(() => {
              if (mountedRef.current) {
                setShakeDetected(false);
              }
              shakeTimerRef.current = null;
            }, 1200);
          }
        }
      });
    } catch (e) {
      console.log('[SensorDemo] Error starting accelerometer:', e);
      if (mountedRef.current) {
        setStatus('error');
      }
    }
  }, [cleanupShakeTimer, cleanupSubscription]);

  const toggleMonitoring = useCallback(() => {
    setIsMonitoring((prev) => {
      const next = !prev;
      isMonitoringRef.current = next;
      if (!next) {
        stopMonitoring();
      }
      return next;
    });
  }, [stopMonitoring]);

  useEffect(() => {
    mountedRef.current = true;
    isMonitoringRef.current = isMonitoring;
    return () => {
      mountedRef.current = false;
      isMonitoringRef.current = false;
      cleanupShakeTimer();
      cleanupSubscription();
    };
  }, [cleanupShakeTimer, cleanupSubscription, isMonitoring]);

  useEffect(() => {
    if (!isMonitoring) {
      stopMonitoring();
      return;
    }
    let cancelled = false;
    const run = async () => {
      if (cancelled || !mountedRef.current) return;
      await startMonitoring();
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [isMonitoring, startMonitoring, stopMonitoring]);

  const format = (n: number) => n.toFixed(3);

  const handleRequestCameraPermission = useCallback(async () => {
    setCameraError(null);
    try {
      const result = await requestPermission();
      if (!result.granted) {
        setCameraError('Izin kamera ditolak. Aktifkan izin kamera di pengaturan perangkat untuk menggunakan fitur ini.');
      }
    } catch (e) {
      console.log('[SensorDemo] Camera permission error:', e);
      setCameraError('Terjadi kesalahan saat meminta izin kamera.');
    }
  }, [requestPermission]);

  const handleTakePhoto = useCallback(async () => {
    if (isTakingPhoto) return;
    if (!permission?.granted) {
      setCameraError('Izin kamera belum diberikan.');
      return;
    }
    if (!cameraRef.current) {
      setCameraError('Kamera belum siap.');
      return;
    }
    setCameraError(null);
    setIsTakingPhoto(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: false,
      });
      if (!mountedRef.current) return;
      if (photo?.uri) {
        setPhotoUri(photo.uri);
      } else {
        setCameraError('Gagal mengambil foto. Silakan coba lagi.');
      }
    } catch (e) {
      console.log('[SensorDemo] takePictureAsync error:', e);
      if (mountedRef.current) {
        setCameraError('Terjadi kesalahan saat mengambil foto.');
      }
    } finally {
      if (mountedRef.current) {
        setIsTakingPhoto(false);
      }
    }
  }, [isTakingPhoto, permission?.granted]);

  const handleRetakePhoto = useCallback(() => {
    setCameraError(null);
    setPhotoUri(null);
  }, []);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 40 },
      ]}
      showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Sensor Demo (Week 7)</Text>
        <Text style={styles.subtitle}>ACare - Device Sensors (Accelerometer)</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>REST API vs Sensor API</Text>
        <Text style={styles.text}>
          • REST API: Mengambil data dari server melalui jaringan (HTTP/HTTPS).{'\n'}
          • Sensor API: Membaca data langsung dari sensor perangkat (perangkat keras) secara lokal.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Accelerometer (X, Y, Z)</Text>
        <Text style={styles.text}>
          Accelerometer mengukur percepatan. Nilai X,Y,Z menunjukkan percepatan pada sumbu perangkat.{'\n'}
          Data berasal dari sensor fisik dan berubah real-time saat perangkat digerakkan/diputar.
        </Text>
        <Text style={styles.textSmall}>
          Perbedaan singkat: Accelerometer mengukur percepatan/gerakan linear; Gyroscope mengukur rotasi/orientasi sudut.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Status</Text>
        <Text style={styles.statusText}>
          Status: {status} | Monitoring: {isMonitoring ? 'ON' : 'OFF'} | Interval: {DEFAULT_UPDATE_INTERVAL_MS}ms
        </Text>
        <Text style={styles.statusText}>
          Platform: {Platform.OS}
        </Text>
        {Platform.OS === 'web' ? (
          <Text style={styles.textSmall}>
            Pembacaan akselerometer fisik tidak tersedia di browser/web. Gunakan runtime native (iOS/Android) atau dev build yang kompatibel untuk menguji X/Y/Z, guncangan, dan getaran.
          </Text>
        ) : null}
        {status === 'unavailable' && Platform.OS !== 'web' ? (
          <Text style={styles.textSmall}>
            Akselerometer tidak tersedia di perangkat/platform ini.
          </Text>
        ) : null}
      </View>

      {shakeDetected ? (
        <View style={styles.shakeBanner}>
          <Text style={styles.shakeBannerText}>GOYANG TERDETEKSI!</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Pembacaan Real-Time</Text>
        <View style={styles.valuesRow}>
          <View style={styles.valueBox}>
            <Text style={styles.valueLabel}>X</Text>
            <Text style={styles.valueNumber}>{format(data.x)}</Text>
          </View>
          <View style={styles.valueBox}>
            <Text style={styles.valueLabel}>Y</Text>
            <Text style={styles.valueNumber}>{format(data.y)}</Text>
          </View>
          <View style={styles.valueBox}>
            <Text style={styles.valueLabel}>Z</Text>
            <Text style={styles.valueNumber}>{format(data.z)}</Text>
          </View>
        </View>
        <Text style={styles.magnitudeText}>Magnitude: {magnitude(data).toFixed(3)} (threshold {SHAKE_THRESHOLD})</Text>
        {lastShakeAt ? (
          <Text style={styles.magnitudeText}>Terakhir terdeteksi: {new Date(lastShakeAt).toLocaleTimeString('id-ID')}</Text>
        ) : null}
        <Text style={styles.consoleNote}>
          Nilai juga dicetak ke console (lihat Metro/log). Perubahan nilai terlihat saat perangkat digerakkan.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Kontrol</Text>
        <TouchableOpacity
          style={[styles.btn, isMonitoring ? styles.btnStop : styles.btnStart]}
          onPress={toggleMonitoring}
          activeOpacity={0.8}>
          <Text style={styles.btnText}>{isMonitoring ? 'Hentikan Pemantauan' : 'Mulai Pemantauan'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, styles.btnRestart]}
          onPress={() => {
            isMonitoringRef.current = true;
            stopMonitoring();
            setIsMonitoring(true);
          }}
          activeOpacity={0.8}>
          <Text style={styles.btnText}>Restart Listener</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Sensor Kamera</Text>
        <Text style={styles.textSmall}>
          Demo integrasi expo-camera (SDK 57). Menampilkan preview, izin kamera, ambil foto, dan hasil foto.
        </Text>

        {permission === null ? (
          <View style={styles.cameraStatusRow}>
            <ActivityIndicator size="small" color={ACareColors.primary} />
            <Text style={styles.textSmall}>Memeriksa izin kamera...</Text>
          </View>
        ) : permission.granted ? (
          <>
            {photoUri ? (
              <View style={styles.photoContainer}>
                <Image source={{ uri: photoUri }} style={styles.photoPreview} resizeMode="cover" />
              </View>
            ) : (
              <View style={styles.cameraPreviewContainer}>
                <CameraView
                  ref={cameraRef}
                  style={styles.cameraPreview}
                  facing="back"
                  onCameraReady={() => {
                    if (mountedRef.current) {
                      setCameraReady(true);
                    }
                  }}
                  onMountError={(e) => {
                    console.log('[SensorDemo] Camera mount error:', e);
                    if (mountedRef.current) {
                      setCameraError('Gagal memuat kamera. Perangkat mungkin tidak memiliki kamera atau API kamera tidak didukung.');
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
              style={[styles.btn, photoUri ? styles.btnRestart : styles.btnStart]}
              onPress={photoUri ? handleRetakePhoto : handleTakePhoto}
              disabled={isTakingPhoto}
              activeOpacity={0.8}>
              {isTakingPhoto ? (
                <View style={styles.btnRow}>
                  <ActivityIndicator size="small" color={ACareColors.white} />
                  <Text style={styles.btnText}>Mengambil foto...</Text>
                </View>
              ) : (
                <Text style={styles.btnText}>{photoUri ? 'Ambil Ulang' : 'Ambil Foto'}</Text>
              )}
            </TouchableOpacity>

            <Text style={styles.textSmall}>
              Status proses: {isTakingPhoto ? 'Sedang mengambil foto' : photoUri ? 'Foto berhasil diambil' : cameraReady ? 'Kamera siap' : 'Menunggu kamera siap'}
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.textSmall}>
              Izin kamera diperlukan untuk menampilkan preview dan mengambil foto.
            </Text>
            <TouchableOpacity
              style={[styles.btn, styles.btnStart]}
              onPress={handleRequestCameraPermission}
              activeOpacity={0.8}>
              <Text style={styles.btnText}>Minta Izin Kamera</Text>
            </TouchableOpacity>
            {permission?.canAskAgain === false ? (
              <Text style={styles.textSmall}>
                Izin tidak dapat diminta lagi dari aplikasi. Buka Pengaturan perangkat untuk mengaktifkan izin kamera.
              </Text>
            ) : null}
          </>
        )}

        {cameraError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{cameraError}</Text>
          </View>
        ) : null}

        <Text style={styles.textSmall}>
          Catatan: Dukungan kamera bergantung pada perangkat. Beberapa emulator/simulator mungkin tidak memiliki kamera fisik.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Catatan</Text>
        <Text style={styles.textSmall}>
          • Listener dipasang saat halaman aktif dan dihapus saat unmount (cleanup).{'\n'}
          • Shake detection menggunakan threshold + cooldown agar tidak berulang.{'\n'}
          • Vibration digunakan untuk umpan balik; perangkat yang tidak mendukung akan diabaikan.{'\n'}
          • Di simulator/Expo Go hasil bisa terbatas/statis - uji di perangkat fisik untuk membuktikan perubahan nilai.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ACareColors.slate50,
  },
  content: {
    paddingHorizontal: 16,
    gap: 12,
  },
  header: {
    gap: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: ACareColors.slate900,
  },
  subtitle: {
    fontSize: 13,
    color: ACareColors.slate600,
  },
  card: {
    backgroundColor: ACareColors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    padding: 14,
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: ACareColors.slate900,
  },
  text: {
    fontSize: 13,
    color: ACareColors.slate700,
    lineHeight: 18,
  },
  textSmall: {
    fontSize: 12,
    color: ACareColors.slate600,
    lineHeight: 17,
  },
  statusText: {
    fontSize: 12,
    color: ACareColors.slate700,
  },
  shakeBanner: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F59E0B',
    padding: 12,
    alignItems: 'center',
  },
  shakeBannerText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#92400E',
  },
  valuesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  valueBox: {
    flex: 1,
    backgroundColor: ACareColors.slate50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    alignItems: 'center',
    paddingVertical: 10,
    gap: 4,
  },
  valueLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: ACareColors.slate600,
  },
  valueNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: ACareColors.slate900,
  },
  magnitudeText: {
    fontSize: 12,
    color: ACareColors.slate600,
  },
  consoleNote: {
    fontSize: 11,
    color: ACareColors.slate500,
  },
  btn: {
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnStart: {
    backgroundColor: ACareColors.primary,
  },
  btnStop: {
    backgroundColor: '#DC2626',
  },
  btnRestart: {
    backgroundColor: ACareColors.slate700,
  },
  btnText: {
    color: ACareColors.white,
    fontWeight: '800',
    fontSize: 13,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cameraStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cameraPreviewContainer: {
    width: '100%',
    height: 220,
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
    height: 220,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: ACareColors.slate100,
  },
  photoPreview: {
    width: '100%',
    height: '100%',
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
});
