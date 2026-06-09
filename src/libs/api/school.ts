import type { AuthApiResult, AuthError } from '@/types/auth';
import { getBackendJson } from './client';

const SCHOOLS_ENDPOINT = '/api/v1/web/schools';
const NEAREST_SCHOOL_ENDPOINT = '/api/v1/school/nearest';
const DEFAULT_NEAREST_SCHOOL_RADIUS = 5000;

export type SchoolOption = {
  id: number;
  name: string;
};

export type NearestSchool = {
  schoolId: number;
  name: string;
  campusName: string;
  distance: number;
  inPolygon: boolean;
};

function makeBackendError(message: string): AuthError {
  return { code: 'unknown', message };
}

function makeUnknownError(message = '服务返回格式异常，请稍后重试'): AuthApiResult<never> {
  return { ok: false, error: makeBackendError(message) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function mapSchoolOptions(data: unknown): SchoolOption[] {
  if (!Array.isArray(data)) {
    return [];
  }
  return data
    .filter(
      (item): item is SchoolOption =>
        isRecord(item) && typeof item.id === 'number' && typeof item.name === 'string',
    )
    .map((item) => ({ id: item.id, name: item.name }));
}

function isNearestSchool(value: unknown): value is NearestSchool {
  return (
    isRecord(value) &&
    typeof value.schoolId === 'number' &&
    typeof value.name === 'string' &&
    typeof value.campusName === 'string' &&
    typeof value.distance === 'number' &&
    typeof value.inPolygon === 'boolean'
  );
}

export async function getSchools(): Promise<AuthApiResult<SchoolOption[]>> {
  const result = await getBackendJson<unknown>(SCHOOLS_ENDPOINT);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (Number(result.data.code) !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  return { ok: true, data: mapSchoolOptions(result.data.data) };
}

export async function getNearestSchool(params: {
  lng: number;
  lat: number;
  radius?: number;
}): Promise<AuthApiResult<NearestSchool>> {
  const query = new URLSearchParams({
    lng: String(params.lng),
    lat: String(params.lat),
    radius: String(params.radius ?? DEFAULT_NEAREST_SCHOOL_RADIUS),
  });
  const result = await getBackendJson<unknown>(`${NEAREST_SCHOOL_ENDPOINT}?${query.toString()}`);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  if (Number(result.data.code) !== 200) {
    return { ok: false, error: makeBackendError(result.data.message) };
  }
  if (!isNearestSchool(result.data.data)) {
    return makeUnknownError();
  }
  return { ok: true, data: result.data.data };
}
