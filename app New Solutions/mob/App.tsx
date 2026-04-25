import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SecureStore from 'expo-secure-store';
import { LoginScreen } from './src/screens/LoginScreen';
import { MainShell } from './src/screens/MainShell';
import { AdminLoginScreen } from './src/screens/AdminLoginScreen';
import { AdminShell } from './src/screens/AdminShell';
import { BootSplash } from './src/components/BootSplash';
import { APP_CONFIG } from './src/config/app';
import { createTimeRecord, getToday, loginEmployee, submitAdjustmentRequest, getHistory, loginAdmin, getAdminDashboard, getAdminEmployees, createAdminEmployee, updateAdminEmployee, saveAdminDaySheet, getAdminTimeRecords, updateAdminTimeRecord, updateAdminTimeRecordStatus, getAdminAdjustmentRequests, reviewAdminAdjustmentRequest, getAdminPendingDevices, authorizeAdminPendingDevice, rejectAdminPendingDevice, getAdminEmployeeShifts, saveAdminEmployeeShifts, getEmployeeMonthSheet } from './src/lib/api';
import { createLocalDeviceId } from './src/lib/device';
import type {
  AdjustmentRequestInput,
  AdminLoginInput,
  AdminSession,
  EmployeeLoginInput,
  EmployeeSession,
  HistoryResponse,
  TimeRecordInput,
} from './src/types/api';

const DEVICE_ID_KEY = 'new_point_device_id';

type AuthView = 'employee' | 'admin';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [authView, setAuthView] = useState<AuthView>('employee');
  const [employeeSession, setEmployeeSession] = useState<EmployeeSession | null>(null);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);
  const [deviceId, setDeviceId] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const savedDeviceId = await SecureStore.getItemAsync(DEVICE_ID_KEY);

        if (savedDeviceId) {
          setDeviceId(savedDeviceId);
        } else {
          const newDeviceId = createLocalDeviceId();
          await SecureStore.setItemAsync(DEVICE_ID_KEY, newDeviceId);
          setDeviceId(newDeviceId);
        }
      } catch {
        Alert.alert('Erro', 'Não foi possível preparar os dados locais do app.');
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  const authenticate = useCallback(
    async (input: EmployeeLoginInput) => {
      const payload = await loginEmployee(APP_CONFIG.apiBaseUrl, {
        ...input,
        deviceId,
      });

      return {
        token: payload.token,
        employee: payload.employee,
        device: payload.device,
      } as EmployeeSession;
    },
    [deviceId],
  );

  const authenticateAdmin = useCallback(async (input: AdminLoginInput) => {
    const payload = await loginAdmin(APP_CONFIG.apiBaseUrl, input);
    return {
      token: payload.token,
      admin: payload.admin,
    } as AdminSession;
  }, []);

  const completeSignIn = useCallback(async (nextSession: EmployeeSession) => {
    setEmployeeSession(nextSession);
  }, []);

  const completeAdminSignIn = useCallback(async (nextSession: AdminSession) => {
    setAdminSession(nextSession);
  }, []);

  const signOut = useCallback(async () => {
    setEmployeeSession(null);
    setAuthView('employee');
  }, []);

  const signOutAdmin = useCallback(async () => {
    setAdminSession(null);
    setAuthView('employee');
  }, []);

  const employeeServices = useMemo(
    () => ({
      deviceId,
      authenticate,
      completeSignIn,
      signOut,
      fetchToday: async (token: string) => getToday(APP_CONFIG.apiBaseUrl, token),
      fetchHistory: async (token: string, start: string, end: string): Promise<HistoryResponse> =>
        getHistory(APP_CONFIG.apiBaseUrl, token, start, end),
      fetchMonthSheet: async (token: string, month: string) => getEmployeeMonthSheet(APP_CONFIG.apiBaseUrl, token, month),
      registerTimeRecord: async (token: string, input: Omit<TimeRecordInput, 'deviceId'>) =>
        createTimeRecord(APP_CONFIG.apiBaseUrl, token, {
          ...input,
          deviceId,
        }),
      sendAdjustmentRequest: async (token: string, input: AdjustmentRequestInput) =>
        submitAdjustmentRequest(APP_CONFIG.apiBaseUrl, token, input),
    }),
    [authenticate, completeSignIn, deviceId, signOut],
  );

  const adminServices = useMemo(
    () => ({
      authenticateAdmin,
      completeAdminSignIn,
      signOutAdmin,
      fetchAdminDashboard: async (token: string) => getAdminDashboard(APP_CONFIG.apiBaseUrl, token),
      fetchAdminEmployees: async (token: string) => getAdminEmployees(APP_CONFIG.apiBaseUrl, token),
      createAdminEmployee: async (token: string, input: any) => createAdminEmployee(APP_CONFIG.apiBaseUrl, token, input),
      updateAdminEmployee: async (token: string, employeeId: string, input: any) => updateAdminEmployee(APP_CONFIG.apiBaseUrl, token, employeeId, input),
      fetchAdminTimeRecords: async (token: string, query: any) => getAdminTimeRecords(APP_CONFIG.apiBaseUrl, token, query),
      saveAdminDaySheet: async (token: string, employeeId: string, input: any) => saveAdminDaySheet(APP_CONFIG.apiBaseUrl, token, employeeId, input),
      updateAdminTimeRecordStatus: async (token: string, recordId: string, status: any) => updateAdminTimeRecordStatus(APP_CONFIG.apiBaseUrl, token, recordId, status),
      updateAdminTimeRecord: async (token: string, recordId: string, input: any) => updateAdminTimeRecord(APP_CONFIG.apiBaseUrl, token, recordId, input),
      fetchAdminAdjustmentRequests: async (token: string, status?: any) => getAdminAdjustmentRequests(APP_CONFIG.apiBaseUrl, token, status),
      reviewAdminAdjustmentRequest: async (token: string, requestId: string, input: any) => reviewAdminAdjustmentRequest(APP_CONFIG.apiBaseUrl, token, requestId, input),
      fetchPendingDevices: async (token: string) => getAdminPendingDevices(APP_CONFIG.apiBaseUrl, token),
      authorizePendingDevice: async (token: string, deviceId: string) => authorizeAdminPendingDevice(APP_CONFIG.apiBaseUrl, token, deviceId),
      rejectPendingDevice: async (token: string, deviceId: string) => rejectAdminPendingDevice(APP_CONFIG.apiBaseUrl, token, deviceId),
      fetchEmployeeShifts: async (token: string, employeeId: string) => getAdminEmployeeShifts(APP_CONFIG.apiBaseUrl, token, employeeId),
      saveEmployeeShifts: async (token: string, employeeId: string, input: any) => saveAdminEmployeeShifts(APP_CONFIG.apiBaseUrl, token, employeeId, input),
    }),
    [authenticateAdmin, completeAdminSignIn, signOutAdmin],
  );

  if (booting) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <BootSplash />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {employeeSession ? (
        <MainShell session={employeeSession} services={employeeServices} />
      ) : adminSession ? (
        <AdminShell session={adminSession} services={adminServices} />
      ) : authView === 'admin' ? (
        <AdminLoginScreen services={adminServices} onBack={() => setAuthView('employee')} />
      ) : (
        <LoginScreen services={employeeServices} onOpenAdmin={() => setAuthView('admin')} />
      )}
    </SafeAreaProvider>
  );
}
