/**
 * Stub WEB untuk geofence-service (Week 10).
 *
 * Background geofencing tidak tersedia di browser. Kontrak fungsi sama agar
 * `booking.tsx` tidak bercabang platform dan bundler web tidak memuat
 * `expo-task-manager`.
 */

export const SERVICE_AREA = {
  latitude: -7.9666,
  longitude: 112.6326,
  radius: 500,
} as const;

export const GEOFENCE_TASK_NAME = 'acare.service-area.geofence';

export interface GeofenceOperationResult {
  ok: boolean;
  message: string;
}

export async function startServiceAreaGeofencing(): Promise<GeofenceOperationResult> {
  return { ok: false, message: 'Geofence tidak tersedia di web.' };
}

export async function stopServiceAreaGeofencing(): Promise<GeofenceOperationResult> {
  return { ok: false, message: 'Geofence tidak tersedia di web.' };
}

export async function isServiceAreaGeofencingActive(): Promise<boolean> {
  return false;
}
