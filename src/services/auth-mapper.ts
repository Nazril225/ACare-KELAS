/**
 * Mapper & validator untuk lapisan autentikasi ACare.
 *
 * Mengikuti pola `acare-mapper.ts`: JSON tak tepercaya divalidasi runtime
 * sebelum dianggap sah. `AuthSession` verified agar sesi yang dipulihkan dari
 * storage (SecureStore) tidak langsung dipercaya bentuknya.
 */

import { AuthSession, AuthUser } from '@/types/auth';
import { UserRole } from '@/types/acare';
import { ApiResult, apiFailure, apiSuccess } from './api-types';

const USER_ROLES: readonly UserRole[] = ['customer', 'admin', 'technician'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return isString(value) && (allowed as readonly string[]).includes(value);
}

function isAuthUser(value: unknown): value is AuthUser {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    (value.refId === undefined || isString(value.refId)) &&
    isString(value.name) &&
    isString(value.email) &&
    isOneOf(value.role, USER_ROLES) &&
    (value.phone === undefined || isString(value.phone)) &&
    (value.address === undefined || isString(value.address))
  );
}

export function isAuthSession(value: unknown): value is AuthSession {
  if (!isRecord(value)) return false;
  return (
    isAuthUser(value.user) &&
    isOneOf(value.role, USER_ROLES) &&
    isString(value.token) &&
    isString(value.issuedAt)
  );
}

/** Validasi sesi yang tidak tepercaya (mis. hasil parse JSON storage). */
export function parseAuthSession(json: unknown): ApiResult<AuthSession> {
  if (!isAuthSession(json)) {
    return apiFailure('VALIDATION_ERROR', 'Sesi tersimpan tidak valid.', 422);
  }
  return apiSuccess(json);
}