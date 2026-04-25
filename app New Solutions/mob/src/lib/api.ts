
import { Platform } from 'react-native';
import type {
  AdjustmentRequestInput,
  AdminAdjustmentRequest,
  AdminDashboardResponse,
  AdminDaySheetPayload,
  AdminDaySheetResponse,
  AdminEmployee,
  AdminEmployeePayload,
  AdminLoginInput,
  AdminLoginResponse,
  AdminPendingDevice,
  AdminShiftPayload,
  AdminTimeRecord,
  AdminTimeRecordUpdatePayload,
  EmployeeLoginInput,
  EmployeeLoginResponse,
  EmployeeMonthSheetResponse,
  HistoryResponse,
  RecordStatus,
  RequestStatus,
  TimeRecordInput,
  TodayResponse,
  WorkShift,
} from '../types/api';

async function request<T>(baseUrl: string, path: string, init?: RequestInit, token?: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const message = typeof data?.message === 'string' ? data.message : 'Não foi possível concluir a requisição.';
      throw new Error(message);
    }

    return data as T;
  } finally {
    clearTimeout(timeout);
  }
}

export function loginEmployee(baseUrl: string, input: EmployeeLoginInput) {
  const normalizedPin = input.pin.trim();

  return request<EmployeeLoginResponse>(baseUrl, '/employee/auth/pin', {
    method: 'POST',
    body: JSON.stringify({
      employeeCode: normalizedPin,
      pin: normalizedPin,
      deviceId: input.deviceId,
      deviceName: input.deviceName ?? `New Point ${Platform.OS}`,
      platform: input.platform ?? Platform.OS,
    }),
  });
}

export function loginAdmin(baseUrl: string, input: AdminLoginInput) {
  return request<AdminLoginResponse>(baseUrl, '/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getAdminDashboard(baseUrl: string, token: string) {
  return request<AdminDashboardResponse>(baseUrl, '/admin/dashboard', { method: 'GET' }, token);
}

export function getAdminEmployees(baseUrl: string, token: string) {
  return request<AdminEmployee[]>(baseUrl, '/admin/employees', { method: 'GET' }, token);
}

export function createAdminEmployee(baseUrl: string, token: string, input: AdminEmployeePayload) {
  return request<AdminEmployee>(
    baseUrl,
    '/admin/employees',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    token,
  );
}

export function updateAdminEmployee(baseUrl: string, token: string, employeeId: string, input: Partial<AdminEmployeePayload>) {
  return request<AdminEmployee>(
    baseUrl,
    `/admin/employees/${employeeId}`,
    {
      method: 'PUT',
      body: JSON.stringify(input),
    },
    token,
  );
}

export function getAdminEmployeeShifts(baseUrl: string, token: string, employeeId: string) {
  return request<{ employeeId: string; shifts: WorkShift[] }>(
    baseUrl,
    `/admin/employees/${employeeId}/shifts`,
    { method: 'GET' },
    token,
  );
}

export function saveAdminEmployeeShifts(baseUrl: string, token: string, employeeId: string, input: AdminShiftPayload) {
  return request<{ employeeId: string; shifts: WorkShift[] }>(
    baseUrl,
    `/admin/employees/${employeeId}/shifts`,
    {
      method: 'PUT',
      body: JSON.stringify(input),
    },
    token,
  );
}


export function saveAdminDaySheet(
  baseUrl: string,
  token: string,
  employeeId: string,
  input: AdminDaySheetPayload,
) {
  return request<AdminDaySheetResponse>(
    baseUrl,
    `/admin/employees/${employeeId}/day-sheet`,
    {
      method: 'PUT',
      body: JSON.stringify(input),
    },
    token,
  );
}

export function getAdminTimeRecords(
  baseUrl: string,
  token: string,
  query: { employeeId?: string; status?: RecordStatus; start?: string; end?: string },
) {
  const params = new URLSearchParams();
  if (query.employeeId) params.set('employeeId', query.employeeId);
  if (query.status) params.set('status', query.status);
  if (query.start) params.set('start', query.start);
  if (query.end) params.set('end', query.end);

  return request<AdminTimeRecord[]>(baseUrl, `/admin/time-records?${params.toString()}`, { method: 'GET' }, token);
}

export function updateAdminTimeRecordStatus(baseUrl: string, token: string, recordId: string, status: RecordStatus) {
  return request<AdminTimeRecord>(
    baseUrl,
    `/admin/time-records/${recordId}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    token,
  );
}


export function updateAdminTimeRecord(
  baseUrl: string,
  token: string,
  recordId: string,
  input: AdminTimeRecordUpdatePayload,
) {
  return request<AdminTimeRecord>(
    baseUrl,
    `/admin/time-records/${recordId}`,
    {
      method: 'PUT',
      body: JSON.stringify(input),
    },
    token,
  );
}

export function getAdminAdjustmentRequests(baseUrl: string, token: string, status?: RequestStatus) {
  const suffix = status ? `?status=${encodeURIComponent(status)}` : '';
  return request<AdminAdjustmentRequest[]>(baseUrl, `/admin/adjustment-requests${suffix}`, { method: 'GET' }, token);
}

export function reviewAdminAdjustmentRequest(
  baseUrl: string,
  token: string,
  requestId: string,
  input: { status: Extract<RequestStatus, 'APPROVED' | 'REJECTED'>; reviewNotes?: string },
) {
  return request<AdminAdjustmentRequest>(
    baseUrl,
    `/admin/adjustment-requests/${requestId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
    token,
  );
}

export function getAdminPendingDevices(baseUrl: string, token: string) {
  return request<AdminPendingDevice[]>(baseUrl, '/admin/devices/pending', { method: 'GET' }, token);
}

export function authorizeAdminPendingDevice(baseUrl: string, token: string, deviceId: string) {
  return request<AdminPendingDevice>(
    baseUrl,
    `/admin/devices/${deviceId}/authorize`,
    {
      method: 'PATCH',
    },
    token,
  );
}

export function rejectAdminPendingDevice(baseUrl: string, token: string, deviceId: string) {
  return request<{ success: boolean }>(
    baseUrl,
    `/admin/devices/${deviceId}/reject`,
    {
      method: 'DELETE',
    },
    token,
  );
}

export function getToday(baseUrl: string, token: string) {
  return request<TodayResponse>(baseUrl, '/employee/today', { method: 'GET' }, token);
}

export async function getHistory(baseUrl: string, token: string, start: string, end: string): Promise<HistoryResponse> {
  const data = await request<HistoryResponse | { records?: unknown[] } | unknown[]>(
    baseUrl,
    `/employee/time-records?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`,
    { method: 'GET' },
    token,
  );

  if (Array.isArray(data)) {
    return { records: data as HistoryResponse['records'] };
  }

  return {
    records: Array.isArray((data as { records?: unknown[] }).records)
      ? ((data as { records?: unknown[] }).records as HistoryResponse['records'])
      : [],
  };
}

export function getEmployeeMonthSheet(baseUrl: string, token: string, month: string) {
  return request<EmployeeMonthSheetResponse>(
    baseUrl,
    `/employee/month-sheet?month=${encodeURIComponent(month)}`,
    { method: 'GET' },
    token,
  );
}

export function createTimeRecord(baseUrl: string, token: string, input: TimeRecordInput) {
  return request(
    baseUrl,
    '/employee/time-records',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    token,
  );
}

export function submitAdjustmentRequest(baseUrl: string, token: string, input: AdjustmentRequestInput) {
  return request(
    baseUrl,
    '/employee/adjustment-requests',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    token,
  );
}
