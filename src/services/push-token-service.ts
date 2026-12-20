/**
 * Registrasi Expo Push Token ke server aplikasi — Sprint 09 / Week 11.
 *
 * Token perangkat dikirim dengan `Authorization: Bearer <session.token>` agar
 * server mengetahui akun pemilik perangkat. Saat `EXPO_PUBLIC_API_URL` belum
 * diset, fungsi jujur memakai SIMULASI LOKAL (memori proses) dan melaporkan
 * `source: 'simulation'` — bukan bukti token tersimpan di server.
 */

import { Platform } from 'react-native';

import { ApiResult, apiFailure, apiSuccess } from './api-types';
import { isHttpConfigured } from './http/http-config';
import { requestJson } from './http/http-client';
import { loadSession } from './session-storage';

const PUSH_TOKEN_ENDPOINT = '/devices/push-token';

export interface PushTokenRegistration {
  result: ApiResult<{ token: string }>;
  source: 'server' | 'simulation';
}

export async function registerPushToken(token: string): Promise<PushTokenRegistration> {
  if (!token) {
    return {
      result: apiFailure('VALIDATION_ERROR', 'Token perangkat kosong.', 400),
      source: 'simulation',
    };
  }

  const session = await loadSession();
  if (!session?.token) {
    return {
      result: apiFailure(
        'UNAUTHORIZED',
        'Sesi berakhir. Login agar token dapat dikirim dengan Bearer.',
        401
      ),
      source: 'simulation',
    };
  }

  if (!isHttpConfigured()) {
    return {
      result: apiSuccess<{ token: string }>({ token }, 200),
      source: 'simulation',
    };
  }

  const response = await requestJson({
    path: PUSH_TOKEN_ENDPOINT,
    method: 'POST',
    body: { token, platform: Platform.OS },
  });
  return {
    result: response.ok
      ? apiSuccess<{ token: string }>({ token }, response.status)
      : response,
    source: 'server',
  };
}
