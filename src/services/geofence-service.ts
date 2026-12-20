/**
 * Geofencing area layanan ACare — Sprint 08 / Week 3 (Task 03).
 *
 * Wilayah kampus contoh dari materi: pusat (-7.9666, 112.6326), radius 500 m.
 * Saat perangkat MASUK ke wilayah, task latar belakang memunculkan notifikasi
 * lokal. Task didefinisikan di module scope (wajib untuk eksekusi saat app
 * tidak dibuka) dan memakai `expo-task-manager` + `expo-location`.
 *
 * Catatan jujur: geofence latar belakang dan notifikasi perlu development build
 * pada HP fisik. Expo Go tidak mendukung background location.
 */

import { GeofencingEventType, type LocationRegion } from 'expo-location';
import * as Location from 'expo-location';
import { AndroidImportance } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

export const SERVICE_AREA = {
  latitude: -7.9666,
  longitude: 112.6326,
  radius: 500,
} as const;

export const GEOFENCE_TASK_NAME = 'acare.service-area.geofence';
const REGION_ID = 'acare-service-area';
const CHANNEL_ID = 'acare-geofence';

interface GeofenceEventData {
  eventType: GeofencingEventType;
  region: LocationRegion;
}

export interface GeofenceOperationResult {
  ok: boolean;
  message: string;
}

/** Harus dipanggil di module scope, sebelum aplikasi mungkin dijalankan OS. */
TaskManager.defineTask<GeofenceEventData>(GEOFENCE_TASK_NAME, async ({ data, error }) => {
  if (error || !data) return;
  if (data.eventType !== GeofencingEventType.Enter) return;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'ACare',
      body: 'Anda masuk area layanan ACare. Layanan servis AC kini tersedia.',
      sound: true,
    },
    trigger: null,
  });
});

/**
 * Aktifkan geofence. Izin foreground diminta lebih dulu (dibutuhkan iOS
 * sebelum izin Always), lalu izin latar belakang.
 */
export async function startServiceAreaGeofencing(): Promise<GeofenceOperationResult> {
  if (Platform.OS === 'web') {
    return { ok: false, message: 'Geofence tidak tersedia di web.' };
  }

  try {
    const foreground = await Location.requestForegroundPermissionsAsync();
    if (foreground.status !== 'granted') {
      return { ok: false, message: 'Izin lokasi ditolak. Geofence tidak diaktifkan.' };
    }

    let background = await Location.getBackgroundPermissionsAsync();
    if (background.status !== 'granted') {
      background = await Location.requestBackgroundPermissionsAsync();
    }
    if (background.status !== 'granted') {
      return {
        ok: false,
        message:
          'Izin lokasi latar belakang ditolak. Pilih "Always / Always Allow" lalu coba lagi.',
      };
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Area Layanan ACare',
        importance: AndroidImportance.MAX,
      });
    }

    await Location.startGeofencingAsync(GEOFENCE_TASK_NAME, [
      {
        identifier: REGION_ID,
        latitude: SERVICE_AREA.latitude,
        longitude: SERVICE_AREA.longitude,
        radius: SERVICE_AREA.radius,
        notifyOnEnter: true,
        notifyOnExit: false,
      },
    ]);

    return {
      ok: true,
      message: `Geofence aktif: radius ${SERVICE_AREA.radius} m. Masuk area untuk melihat notifikasi.`,
    };
  } catch {
    return { ok: false, message: 'Gagal mengaktifkan geofence. Coba lagi.' };
  }
}

/** Hentikan pemantauan agar GPS tidak terus aktif (optimasi baterai). */
export async function stopServiceAreaGeofencing(): Promise<GeofenceOperationResult> {
  if (Platform.OS === 'web') {
    return { ok: false, message: 'Geofence tidak tersedia di web.' };
  }
  try {
    await Location.stopGeofencingAsync(GEOFENCE_TASK_NAME);
    return { ok: true, message: 'Geofence dimatikan. Pemantauan lokasi dihentikan.' };
  } catch {
    return { ok: false, message: 'Gagal mematikan geofence.' };
  }
}

export async function isServiceAreaGeofencingActive(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    return await TaskManager.isTaskRegisteredAsync(GEOFENCE_TASK_NAME);
  } catch {
    return false;
  }
}
