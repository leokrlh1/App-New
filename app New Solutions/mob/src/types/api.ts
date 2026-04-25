
export type Employee = {
  id: string;
  name: string;
  employeeCode: string;
  role: string;
  department?: string | null;
};

export type DeviceStatus = {
  authorized: boolean;
  deviceId?: string;
};

export type EmployeeSession = {
  token: string;
  employee: Employee;
  device: DeviceStatus;
};

export type AdminUser = {
  id?: string;
  name?: string;
  email: string;
  role?: string;
  companyId?: string;
};

export type AdminSession = {
  token: string;
  admin: AdminUser;
};

export type EmployeeLoginInput = {
  pin: string;
  deviceId?: string;
  deviceName?: string;
  platform?: string;
};

export type EmployeeLoginResponse = {
  token: string;
  employee: Employee;
  device: DeviceStatus;
};

export type AdminLoginInput = {
  email: string;
  password: string;
};

export type AdminLoginResponse = {
  token: string;
  admin: AdminUser;
};

export type WorkedTime = {
  milliseconds: number;
  formatted: string;
};

export type RecordType = 'CLOCK_IN' | 'BREAK_START' | 'BREAK_END' | 'CLOCK_OUT';
export type RecordStatus = 'CONFIRMED' | 'PENDING' | 'REJECTED' | 'MANUAL';
export type EmployeeStatus = 'ACTIVE' | 'INACTIVE' | 'BLOCKED';

export type RequestType =
  | 'FORGOT_PUNCH'
  | 'TIME_ADJUSTMENT'
  | 'LATE_JUSTIFICATION'
  | 'EXTERNAL_WORK'
  | 'APP_ISSUE';

export type RequestStatus = 'OPEN' | 'APPROVED' | 'REJECTED';

export type TimeRecord = {
  id: string;
  type: RecordType;
  status?: string;
  notes?: string | null;
  recordedAtServer?: string;
  createdAt?: string;
  latitude?: number;
  longitude?: number;
};

export type TodayResponse = {
  employee: Employee;
  currentStatus: string;
  nextAllowedTypes: RecordType[];
  workedTime: WorkedTime;
  records?: TimeRecord[];
};

export type HistoryResponse = {
  records: TimeRecord[];
};

export type TimeRecordInput = {
  type: RecordType;
  latitude: number;
  longitude: number;
  deviceId: string;
  notes?: string;
};

export type AdjustmentRequestInput = {
  requestType: RequestType;
  referenceDate: string;
  requestedTime?: string;
  description: string;
};

export type AdminDashboardResponse = {
  activeEmployees: number;
  todayRecords: number;
  pendingRecords: number;
  openRequests: number;
};

export type AdminEmployeeDevice = {
  id: string;
  deviceId: string;
  deviceName: string;
  platform: string;
  authorized: boolean;
  lastLoginAt?: string | null;
};

export type WorkShift = {
  id?: string;
  weekday: number;
  startTime: string;
  endTime: string;
  breakStartTime?: string | null;
  breakEndTime?: string | null;
  lateToleranceMinutes?: number;
};

export type AdminEmployee = {
  id: string;
  name: string;
  employeeCode: string;
  role: string;
  department?: string | null;
  status: EmployeeStatus;
  devices?: AdminEmployeeDevice[];
  shifts?: WorkShift[];
};

export type AdminEmployeePayload = {
  name: string;
  employeeCode: string;
  pin?: string;
  role: string;
  department?: string;
  status: EmployeeStatus;
};

export type AdminTimeRecord = {
  id: string;
  type: RecordType;
  status: RecordStatus;
  notes?: string | null;
  recordedAtServer: string;
  recordedAtDevice?: string | null;
  deviceId: string;
  employee: Employee;
};

export type AdminTimeRecordUpdatePayload = {
  type?: RecordType;
  status?: RecordStatus;
  recordedAtServer?: string;
  notes?: string;
};

export type AdminAdjustmentRequest = {
  id: string;
  requestType: RequestType;
  status: RequestStatus;
  description: string;
  referenceDate: string;
  requestedTime?: string | null;
  reviewNotes?: string | null;
  employee: Employee;
  createdAt: string;
};

export type AdminPendingDevice = {
  id: string;
  deviceId: string;
  deviceName: string;
  platform: string;
  authorized: boolean;
  createdAt: string;
  employee: Employee;
};

export type MonthSheetRow = {
  dateKey: string;
  dateLabel: string;
  weekdayLabel: string;
  entry: string;
  breakStart: string;
  breakEnd: string;
  exit: string;
  workedMinutes: number;
  extraMinutes: number;
  absent: boolean;
};

export type MonthSheetSummary = {
  workedDays: number;
  monthlyMinutes: number;
  extraMinutes: number;
  absences: number;
};

export type EmployeeMonthSheetResponse = {
  employee: Employee;
  month: string;
  rows: MonthSheetRow[];
  summary: MonthSheetSummary;
};

export type AdminShiftPayload = {
  shifts: WorkShift[];
};


export type AdminDaySheetPayload = {
  date: string;
  entry?: string;
  breakStart?: string;
  breakEnd?: string;
  exit?: string;
  notes?: string;
};

export type AdminDaySheetResponse = {
  employeeId: string;
  date: string;
  records: AdminTimeRecord[];
};
