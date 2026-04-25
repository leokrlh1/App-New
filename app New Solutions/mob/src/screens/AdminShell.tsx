
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MatrixScaffold } from '../components/MatrixScaffold';
import { AppButton } from '../components/AppButton';
import { AppCard } from '../components/AppCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { colors } from '../theme/colors';
import { requireLocalDeviceAuth } from '../lib/localAuth';
import type {
  AdminAdjustmentRequest,
  AdminDashboardResponse,
  AdminEmployee,
  AdminDaySheetPayload,
  AdminPendingDevice,
  AdminSession,
  AdminTimeRecord,
  EmployeeStatus,
  RecordStatus,
  RequestStatus,
  WorkShift,
  RecordType,
} from '../types/api';

type AdminTab = 'overview' | 'employees' | 'scales' | 'records' | 'requests' | 'devices';

type EmployeeForm = {
  id?: string;
  name: string;
  employeeCode: string;
  role: string;
  department: string;
  status: EmployeeStatus;
};

type ScaleDraftItem = {
  weekday: number;
  label: string;
  enabled: boolean;
  startTime: string;
  endTime: string;
  breakStartTime: string;
  breakEndTime: string;
};

type DaySheetForm = {
  date: string;
  entry: string;
  breakStart: string;
  breakEnd: string;
  exit: string;
  notes: string;
};

const weekdayOptions: Array<{ value: number; label: string }> = [
  { value: 1, label: 'Segunda' },
  { value: 2, label: 'Terça' },
  { value: 3, label: 'Quarta' },
  { value: 4, label: 'Quinta' },
  { value: 5, label: 'Sexta' },
  { value: 6, label: 'Sábado' },
  { value: 0, label: 'Domingo' },
];

const tabItems: Array<{ key: AdminTab; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'overview', label: 'Visão geral', icon: 'grid-outline' },
  { key: 'employees', label: 'Funcionários', icon: 'people-outline' },
  { key: 'scales', label: 'Escalas', icon: 'calendar-outline' },
  { key: 'records', label: 'Pontos', icon: 'time-outline' },
  { key: 'requests', label: 'Solicitações', icon: 'document-text-outline' },
  { key: 'devices', label: 'Dispositivos', icon: 'phone-portrait-outline' },
];

const statusOptions: EmployeeStatus[] = ['ACTIVE', 'INACTIVE', 'BLOCKED'];
const recordStatusOptions: Array<'ALL' | RecordStatus> = ['ALL', 'CONFIRMED', 'PENDING', 'REJECTED', 'MANUAL'];
const requestStatusOptions: Array<'ALL' | RequestStatus> = ['ALL', 'OPEN', 'APPROVED', 'REJECTED'];

function monthStart() {
  const date = new Date();
  return new Date(date.getFullYear(), date.getMonth(), 1).toISOString().slice(0, 10);
}

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(value?: string | null) {
  if (!value) return '--';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('pt-BR');
}

function formatShortDate(value?: string | null) {
  if (!value) return '--';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('pt-BR');
}


function toInputDate(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function toInputTime(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function emptyDaySheetForm(): DaySheetForm {
  return {
    date: todayString(),
    entry: '',
    breakStart: '',
    breakEnd: '',
    exit: '',
    notes: '',
  };
}


function buildDaySheetFromRecords(records: AdminTimeRecord[], date: string): DaySheetForm {
  const sameDay = records
    .filter((item) => toInputDate(item.recordedAtServer) === date)
    .sort((a, b) => new Date(a.recordedAtServer).getTime() - new Date(b.recordedAtServer).getTime());

  const pick = (type: RecordType) => sameDay.find((item) => item.type === type);

  return {
    date,
    entry: toInputTime(pick('CLOCK_IN')?.recordedAtServer),
    breakStart: toInputTime(pick('BREAK_START')?.recordedAtServer),
    breakEnd: toInputTime(pick('BREAK_END')?.recordedAtServer),
    exit: toInputTime([...sameDay].reverse().find((item) => item.type === 'CLOCK_OUT')?.recordedAtServer),
    notes: sameDay.map((item) => item.notes).filter(Boolean).join(' • '),
  };
}

function emptyEmployeeForm(): EmployeeForm {
  return {
    name: '',
    employeeCode: '',
    role: '',
    department: '',
    status: 'ACTIVE',
  };
}

function createEmptyScaleDraft(): ScaleDraftItem[] {
  return weekdayOptions.map((item) => ({
    weekday: item.value,
    label: item.label,
    enabled: false,
    startTime: '08:00',
    endTime: '17:00',
    breakStartTime: '12:00',
    breakEndTime: '13:00',
  }));
}

function mapShiftsToDraft(shifts: WorkShift[]): ScaleDraftItem[] {
  const base = createEmptyScaleDraft();
  return base.map((item) => {
    const match = shifts.find((shift) => shift.weekday === item.weekday);
    if (!match) return item;
    return {
      ...item,
      enabled: true,
      startTime: match.startTime,
      endTime: match.endTime,
      breakStartTime: match.breakStartTime ?? '12:00',
      breakEndTime: match.breakEndTime ?? '13:00',
    };
  });
}

export function AdminShell({
  session,
  services,
}: {
  session: AdminSession;
  services: {
    fetchAdminDashboard: (token: string) => Promise<AdminDashboardResponse>;
    fetchAdminEmployees: (token: string) => Promise<AdminEmployee[]>;
    createAdminEmployee: (token: string, input: any) => Promise<AdminEmployee>;
    updateAdminEmployee: (token: string, employeeId: string, input: any) => Promise<AdminEmployee>;
    fetchEmployeeShifts: (token: string, employeeId: string) => Promise<{ employeeId: string; shifts: WorkShift[] }>;
    saveEmployeeShifts: (token: string, employeeId: string, input: { shifts: WorkShift[] }) => Promise<{ employeeId: string; shifts: WorkShift[] }>;
    fetchAdminTimeRecords: (token: string, query: { employeeId?: string; status?: RecordStatus; start?: string; end?: string }) => Promise<AdminTimeRecord[]>;
    saveAdminDaySheet: (token: string, employeeId: string, input: AdminDaySheetPayload) => Promise<any>;
    updateAdminTimeRecordStatus: (token: string, recordId: string, status: RecordStatus) => Promise<AdminTimeRecord>;
    updateAdminTimeRecord: (token: string, recordId: string, input: { type?: RecordType; status?: RecordStatus; recordedAtServer?: string; notes?: string }) => Promise<AdminTimeRecord>;
    fetchAdminAdjustmentRequests: (token: string, status?: RequestStatus) => Promise<AdminAdjustmentRequest[]>;
    reviewAdminAdjustmentRequest: (token: string, requestId: string, input: { status: 'APPROVED' | 'REJECTED'; reviewNotes?: string }) => Promise<AdminAdjustmentRequest>;
    fetchPendingDevices: (token: string) => Promise<AdminPendingDevice[]>;
    authorizePendingDevice: (token: string, deviceId: string) => Promise<AdminPendingDevice>;
    rejectPendingDevice: (token: string, deviceId: string) => Promise<{ success: boolean }>;
    signOutAdmin: () => Promise<void>;
  };
}) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<AdminDashboardResponse | null>(null);
  const [employees, setEmployees] = useState<AdminEmployee[]>([]);
  const [records, setRecords] = useState<AdminTimeRecord[]>([]);
  const [requests, setRequests] = useState<AdminAdjustmentRequest[]>([]);
  const [devices, setDevices] = useState<AdminPendingDevice[]>([]);
  const [search, setSearch] = useState('');
  const [recordStatus, setRecordStatus] = useState<'ALL' | RecordStatus>('ALL');
  const [requestStatus, setRequestStatus] = useState<'ALL' | RequestStatus>('ALL');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [rangeStart, setRangeStart] = useState(monthStart());
  const [rangeEnd, setRangeEnd] = useState(todayString());
  const [employeeModalVisible, setEmployeeModalVisible] = useState(false);
  const [employeeForm, setEmployeeForm] = useState<EmployeeForm>(emptyEmployeeForm());
  const [scaleDraft, setScaleDraft] = useState<ScaleDraftItem[]>(createEmptyScaleDraft());
  const [daySheetModalVisible, setDaySheetModalVisible] = useState(false);
  const [daySheetForm, setDaySheetForm] = useState<DaySheetForm>(emptyDaySheetForm());
  const [actionId, setActionId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    const data = await services.fetchAdminDashboard(session.token);
    setDashboard(data);
  }, [services, session.token]);

  const loadEmployees = useCallback(async () => {
    const data = await services.fetchAdminEmployees(session.token);
    setEmployees(data);
    if (!selectedEmployeeId && data[0]?.id) {
      setSelectedEmployeeId(data[0].id);
    }
  }, [services, session.token, selectedEmployeeId]);

  const loadRequests = useCallback(async () => {
    const data = await services.fetchAdminAdjustmentRequests(session.token, requestStatus === 'ALL' ? undefined : requestStatus);
    setRequests(data);
  }, [requestStatus, services, session.token]);

  const loadDevices = useCallback(async () => {
    const data = await services.fetchPendingDevices(session.token);
    setDevices(data);
  }, [services, session.token]);

  const loadRecords = useCallback(async () => {
    const data = await services.fetchAdminTimeRecords(session.token, {
      employeeId: selectedEmployeeId || undefined,
      status: recordStatus === 'ALL' ? undefined : recordStatus,
      start: rangeStart,
      end: rangeEnd,
    });
    setRecords(data);
  }, [recordStatus, rangeEnd, rangeStart, selectedEmployeeId, services, session.token]);

  const loadScale = useCallback(async () => {
    if (!selectedEmployeeId) {
      setScaleDraft(createEmptyScaleDraft());
      return;
    }
    const data = await services.fetchEmployeeShifts(session.token, selectedEmployeeId);
    setScaleDraft(mapShiftsToDraft(data.shifts));
  }, [selectedEmployeeId, services, session.token]);

  const refreshCurrent = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([loadOverview(), loadEmployees(), loadRequests(), loadDevices(), loadRecords()]);
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível atualizar o painel admin.');
    } finally {
      setLoading(false);
    }
  }, [loadDevices, loadEmployees, loadOverview, loadRecords, loadRequests]);

  useEffect(() => {
    void refreshCurrent();
  }, [refreshCurrent]);

  useEffect(() => {
    if (tab === 'records') void loadRecords();
  }, [tab, recordStatus, selectedEmployeeId, rangeStart, rangeEnd, loadRecords]);

  useEffect(() => {
    if (tab === 'requests') void loadRequests();
  }, [tab, requestStatus, loadRequests]);

  useEffect(() => {
    if (tab === 'scales') void loadScale();
  }, [tab, loadScale]);

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return employees;
    return employees.filter((item) =>
      [item.name, item.employeeCode, item.role, item.department || '', item.status].some((value) =>
        value.toLowerCase().includes(query),
      ),
    );
  }, [employees, search]);

  const selectedEmployee = useMemo(
    () => employees.find((item) => item.id === selectedEmployeeId) ?? filteredEmployees[0] ?? null,
    [employees, filteredEmployees, selectedEmployeeId],
  );

  const runSecureAdminAction = useCallback(async (promptMessage: string, action: () => Promise<void>) => {
    await requireLocalDeviceAuth({ promptMessage });
    await action();
  }, []);

  const openCreateEmployee = () => {
    setEmployeeForm(emptyEmployeeForm());
    setEmployeeModalVisible(true);
  };

  const openEditEmployee = (employee: AdminEmployee) => {
    setEmployeeForm({
      id: employee.id,
      name: employee.name,
      employeeCode: employee.employeeCode,
      role: employee.role,
      department: employee.department || '',
      status: employee.status,
    });
    setEmployeeModalVisible(true);
  };

  const saveEmployee = async () => {
    const employeeCode = employeeForm.employeeCode.replace(/\D/g, '');
    if (!employeeForm.name.trim() || !employeeForm.role.trim()) {
      Alert.alert('Campos obrigatórios', 'Informe nome e cargo do funcionário.');
      return;
    }
    if (employeeCode.length < 4) {
      Alert.alert('Matrícula inválida', 'A matrícula precisa ter no mínimo 4 dígitos.');
      return;
    }

    try {
      setActionId('employee-save');
      await runSecureAdminAction('Confirme a ação de administrador', async () => {
        if (employeeForm.id) {
          await services.updateAdminEmployee(session.token, employeeForm.id, {
            name: employeeForm.name.trim(),
            employeeCode,
            pin: employeeCode,
            role: employeeForm.role.trim(),
            department: employeeForm.department.trim(),
            status: employeeForm.status,
          });
        } else {
          await services.createAdminEmployee(session.token, {
            name: employeeForm.name.trim(),
            employeeCode,
            pin: employeeCode,
            role: employeeForm.role.trim(),
            department: employeeForm.department.trim(),
            status: employeeForm.status,
          });
        }
      });
      setEmployeeModalVisible(false);
      setEmployeeForm(emptyEmployeeForm());
      await Promise.all([loadEmployees(), loadOverview()]);
      Alert.alert('Funcionário salvo', 'Cadastro sincronizado com o backend. O PIN do app é igual à matrícula.');
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível salvar o funcionário.');
    } finally {
      setActionId(null);
    }
  };

  const toggleEmployeeStatus = async (employee: AdminEmployee) => {
    const nextStatus: EmployeeStatus = employee.status === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE';
    try {
      setActionId(`employee-${employee.id}`);
      await runSecureAdminAction('Confirme a atualização do funcionário', async () => {
        await services.updateAdminEmployee(session.token, employee.id, { status: nextStatus });
      });
      await Promise.all([loadEmployees(), loadOverview()]);
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível atualizar o status.');
    } finally {
      setActionId(null);
    }
  };

  const showDeleteUnavailable = (employee: AdminEmployee) => {
    Alert.alert(
      'Exclusão indisponível',
      `O backend atual ainda não possui rota DELETE para ${employee.name}. Posso bloquear o acesso agora e adicionar exclusão real depois.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: employee.status === 'ACTIVE' ? 'Bloquear agora' : 'Ativar agora', onPress: () => void toggleEmployeeStatus(employee) },
      ],
    );
  };

  const updateRecordStatus = async (record: AdminTimeRecord, status: RecordStatus) => {
    try {
      setActionId(`record-${record.id}-${status}`);
      await runSecureAdminAction('Confirme a alteração da folha de ponto', async () => {
        await services.updateAdminTimeRecordStatus(session.token, record.id, status);
      });
      await Promise.all([loadRecords(), loadOverview()]);
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível atualizar o ponto.');
    } finally {
      setActionId(null);
    }
  };

  const openDaySheetEditor = (date?: string) => {
    const targetDate = date || rangeStart || todayString();
    setDaySheetForm(buildDaySheetFromRecords(records, targetDate));
    setDaySheetModalVisible(true);
  };

  const saveDaySheet = async () => {
    if (!selectedEmployeeId) {
      Alert.alert('Selecione um funcionário', 'Escolha um colaborador antes de editar a folha.');
      return;
    }

    if (!daySheetForm.date) {
      Alert.alert('Data obrigatória', 'Informe a data da folha que será ajustada.');
      return;
    }

    try {
      setActionId('day-sheet-save');
      await runSecureAdminAction('Confirme a edição da folha de ponto', async () => {
        await services.saveAdminDaySheet(session.token, selectedEmployeeId, {
          date: daySheetForm.date,
          entry: daySheetForm.entry.trim() || undefined,
          breakStart: daySheetForm.breakStart.trim() || undefined,
          breakEnd: daySheetForm.breakEnd.trim() || undefined,
          exit: daySheetForm.exit.trim() || undefined,
          notes: daySheetForm.notes.trim() || undefined,
        });
      });
      setDaySheetModalVisible(false);
      setDaySheetForm(emptyDaySheetForm());
      await Promise.all([loadRecords(), loadOverview()]);
      Alert.alert('Folha atualizada', 'Entrada, intervalo e saída do dia foram ajustados com sucesso.');
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível salvar a folha do dia.');
    } finally {
      setActionId(null);
    }
  };

  const reviewRequest = async (item: AdminAdjustmentRequest, status: 'APPROVED' | 'REJECTED') => {
    try {
      setActionId(`request-${item.id}-${status}`);
      await runSecureAdminAction('Confirme a revisão da solicitação', async () => {
        await services.reviewAdminAdjustmentRequest(session.token, item.id, { status });
      });
      await Promise.all([loadRequests(), loadOverview()]);
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível revisar a solicitação.');
    } finally {
      setActionId(null);
    }
  };

  const authorizeDevice = async (item: AdminPendingDevice) => {
    try {
      setActionId(`device-${item.id}-authorize`);
      await runSecureAdminAction('Confirme a autorização do dispositivo', async () => {
        await services.authorizePendingDevice(session.token, item.id);
      });
      await Promise.all([loadDevices(), loadOverview()]);
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível autorizar o dispositivo.');
    } finally {
      setActionId(null);
    }
  };

  const rejectDevice = async (item: AdminPendingDevice) => {
    try {
      setActionId(`device-${item.id}-reject`);
      await runSecureAdminAction('Confirme a recusa do dispositivo', async () => {
        await services.rejectPendingDevice(session.token, item.id);
      });
      await Promise.all([loadDevices(), loadOverview()]);
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível recusar o dispositivo.');
    } finally {
      setActionId(null);
    }
  };

  const saveScale = async () => {
    if (!selectedEmployeeId) {
      Alert.alert('Selecione um funcionário', 'Escolha um colaborador para salvar a escala.');
      return;
    }
    try {
      setActionId('scale-save');
      const shifts = scaleDraft
        .filter((item) => item.enabled)
        .map((item) => ({
          weekday: item.weekday,
          startTime: item.startTime,
          endTime: item.endTime,
          breakStartTime: item.breakStartTime || null,
          breakEndTime: item.breakEndTime || null,
          lateToleranceMinutes: 10,
        }));

      await runSecureAdminAction('Confirme a atualização da escala', async () => {
        await services.saveEmployeeShifts(session.token, selectedEmployeeId, { shifts });
      });

      await Promise.all([loadScale(), loadEmployees()]);
      Alert.alert('Escala salva', 'Dias, horários e intervalo automático atualizados com sucesso.');
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível salvar a escala.');
    } finally {
      setActionId(null);
    }
  };

  return (
    <MatrixScaffold overlayOpacity={0.16}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void refreshCurrent()} tintColor={colors.primary} />}
      >
        <ScreenHeader
          eyebrow="Admin mobile"
          title="Operação administrativa"
          subtitle="Gerencie funcionários, escalas, pontos, solicitações e dispositivos com ações rápidas no celular."
        />

        <AppCard>
          <View style={styles.topRow}>
            <View style={styles.avatar}>
              <Ionicons name="shield-checkmark-outline" size={22} color={colors.primary} />
            </View>
            <View style={styles.topTextWrap}>
              <Text style={styles.itemTitle}>{session.admin.name || 'Administrador'}</Text>
              <Text style={styles.itemSubTitle}>{session.admin.email}</Text>
            </View>
          </View>

          <View style={styles.tabWrap}>
            {tabItems.map((item) => {
              const active = tab === item.key;
              return (
                <Pressable key={item.key} onPress={() => setTab(item.key)} style={[styles.tabChip, active && styles.tabChipActive]}>
                  <Ionicons name={item.icon} size={16} color={colors.text} />
                  <Text style={styles.tabChipText}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </AppCard>

        {tab === 'overview' && (
          <>
            <View style={styles.grid}>
              <SummaryCard icon="people-outline" label="Funcionários ativos" value={String(dashboard?.activeEmployees ?? '--')} />
              <SummaryCard icon="time-outline" label="Registros hoje" value={String(dashboard?.todayRecords ?? '--')} />
              <SummaryCard icon="alert-circle-outline" label="Pendências" value={String(dashboard?.pendingRecords ?? '--')} />
              <SummaryCard icon="mail-outline" label="Solicitações" value={String(dashboard?.openRequests ?? '--')} />
            </View>

            <AppCard>
              <Text style={styles.itemTitle}>Ações rápidas</Text>
              <Text style={styles.itemText}>O web continua sendo a base principal, mas o admin mobile agora resolve operações diárias mais rápidas.</Text>
              <View style={styles.actionsWrap}>
                <AppButton label="Atualizar dados" onPress={() => void refreshCurrent()} loading={loading} />
                <AppButton label="Sair do admin" variant="secondary" onPress={() => void services.signOutAdmin()} />
              </View>
            </AppCard>
          </>
        )}

        {tab === 'employees' && (
          <>
            <AppCard>
              <Text style={styles.itemTitle}>Gerenciar funcionários</Text>
              <Text style={styles.itemText}>Cadastre, edite e controle o acesso dos colaboradores. O PIN do app continua igual à matrícula.</Text>
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Buscar por nome, matrícula ou cargo"
                placeholderTextColor={colors.textSoft}
                style={styles.input}
              />
              <View style={styles.actionsWrap}>
                <AppButton label="Novo funcionário" onPress={openCreateEmployee} />
                <AppButton label="Atualizar lista" variant="secondary" onPress={() => void loadEmployees()} />
              </View>
            </AppCard>

            {filteredEmployees.map((employee) => (
              <AppCard key={employee.id}>
                <View style={styles.rowBetween}>
                  <View style={styles.employeeMain}>
                    <Text style={styles.itemTitle}>{employee.name}</Text>
                    <Text style={styles.metaText}>{employee.role} • matrícula {employee.employeeCode}</Text>
                    <Text style={styles.metaText}>{employee.department || 'Sem setor'} • {employee.status}</Text>
                  </View>
                  <View style={styles.badgeNeutral}>
                    <Text style={styles.badgeText}>PIN {employee.employeeCode}</Text>
                  </View>
                </View>
                <View style={styles.actionsGrid}>
                  <AppButton label="Editar" variant="secondary" onPress={() => openEditEmployee(employee)} />
                  <AppButton
                    label={employee.status === 'ACTIVE' ? 'Bloquear' : 'Ativar'}
                    variant="secondary"
                    onPress={() => void toggleEmployeeStatus(employee)}
                    loading={actionId === `employee-${employee.id}`}
                  />
                  <AppButton label="Excluir" variant="secondary" onPress={() => showDeleteUnavailable(employee)} />
                </View>
              </AppCard>
            ))}
          </>
        )}

        {tab === 'scales' && (
          <>
            <AppCard>
              <Text style={styles.itemTitle}>Escala de trabalho</Text>
              <Text style={styles.itemText}>Defina os dias de trabalho, horário de entrada/saída e o intervalo que será registrado automaticamente para quem estiver em serviço.</Text>
              <View style={styles.employeePills}>
                {employees.map((employee) => (
                  <Pressable
                    key={employee.id}
                    onPress={() => setSelectedEmployeeId(employee.id)}
                    style={[styles.employeePill, selectedEmployeeId === employee.id && styles.employeePillActive]}
                  >
                    <Text style={styles.employeePillText}>{employee.name.split(' ')[0]}</Text>
                  </Pressable>
                ))}
              </View>
            </AppCard>

            {selectedEmployee ? (
              <AppCard>
                <Text style={styles.itemTitle}>Escala de {selectedEmployee.name}</Text>
                <Text style={styles.itemText}>Dias sem qualquer ponto serão tratados como falta na folha de ponto do mês.</Text>
                <View style={styles.scaleList}>
                  {scaleDraft.map((item, index) => (
                    <View key={item.weekday} style={styles.scaleCard}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.scaleTitle}>{item.label}</Text>
                        <Pressable
                          onPress={() => setScaleDraft((prev) => prev.map((row, rowIndex) => rowIndex === index ? { ...row, enabled: !row.enabled } : row))}
                          style={[styles.toggleChip, item.enabled && styles.toggleChipActive]}
                        >
                          <Text style={styles.toggleChipText}>{item.enabled ? 'Ativo' : 'Folga'}</Text>
                        </Pressable>
                      </View>
                      {item.enabled ? (
                        <>
                          <View style={styles.rowGap}>
                            <TextInput value={item.startTime} onChangeText={(value) => setScaleDraft((prev) => prev.map((row, rowIndex) => rowIndex === index ? { ...row, startTime: value } : row))} style={[styles.input, styles.halfInput]} placeholder="Entrada" placeholderTextColor={colors.textSoft} />
                            <TextInput value={item.endTime} onChangeText={(value) => setScaleDraft((prev) => prev.map((row, rowIndex) => rowIndex === index ? { ...row, endTime: value } : row))} style={[styles.input, styles.halfInput]} placeholder="Saída" placeholderTextColor={colors.textSoft} />
                          </View>
                          <View style={styles.rowGap}>
                            <TextInput value={item.breakStartTime} onChangeText={(value) => setScaleDraft((prev) => prev.map((row, rowIndex) => rowIndex === index ? { ...row, breakStartTime: value } : row))} style={[styles.input, styles.halfInput]} placeholder="Início intervalo" placeholderTextColor={colors.textSoft} />
                            <TextInput value={item.breakEndTime} onChangeText={(value) => setScaleDraft((prev) => prev.map((row, rowIndex) => rowIndex === index ? { ...row, breakEndTime: value } : row))} style={[styles.input, styles.halfInput]} placeholder="Fim intervalo" placeholderTextColor={colors.textSoft} />
                          </View>
                        </>
                      ) : null}
                    </View>
                  ))}
                </View>
                <AppButton label="Salvar escala" onPress={() => void saveScale()} loading={actionId === 'scale-save'} />
              </AppCard>
            ) : null}
          </>
        )}

        {tab === 'records' && (
          <>
            <AppCard>
              <Text style={styles.itemTitle}>Gerenciar pontos</Text>
              <Text style={styles.itemText}>Selecione um funcionário e ajuste corretamente a folha do dia com data, entrada, intervalo e saída.</Text>
              <View style={styles.employeePills}>
                {employees.map((employee) => (
                  <Pressable
                    key={employee.id}
                    onPress={() => setSelectedEmployeeId(employee.id)}
                    style={[styles.employeePill, selectedEmployeeId === employee.id && styles.employeePillActive]}
                  >
                    <Text style={styles.employeePillText}>{employee.name.split(' ')[0]}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.rowGap}>
                <TextInput value={rangeStart} onChangeText={setRangeStart} placeholder="AAAA-MM-DD" placeholderTextColor={colors.textSoft} style={[styles.input, styles.halfInput]} />
                <TextInput value={rangeEnd} onChangeText={setRangeEnd} placeholder="AAAA-MM-DD" placeholderTextColor={colors.textSoft} style={[styles.input, styles.halfInput]} />
              </View>
              <View style={styles.filterRow}>
                {recordStatusOptions.map((option) => (
                  <Pressable key={option} onPress={() => setRecordStatus(option)} style={[styles.filterChip, recordStatus === option && styles.filterChipActive]}>
                    <Text style={styles.filterChipText}>{option === 'ALL' ? 'Todos' : option}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.actionsWrap}>
                <AppButton label="Novo ajuste do dia" onPress={() => openDaySheetEditor()} />
                <AppButton label="Atualizar folha" variant="secondary" onPress={() => void loadRecords()} />
              </View>
            </AppCard>

            {records.map((record) => (
              <AppCard key={record.id}>
                <View style={styles.rowBetween}>
                  <View style={styles.employeeMain}>
                    <Text style={styles.itemTitle}>{record.employee.name}</Text>
                    <Text style={styles.metaText}>{record.type} • {record.status}</Text>
                    <Text style={styles.metaText}>{formatDate(record.recordedAtServer)}</Text>
                  </View>
                  <View style={styles.badgeNeutral}>
                    <Text style={styles.badgeText}>{record.employee.employeeCode}</Text>
                  </View>
                </View>
                <View style={styles.actionsGrid}>
                  <AppButton label="Editar folha do dia" variant="secondary" onPress={() => openDaySheetEditor(toInputDate(record.recordedAtServer))} />
                  <AppButton label="Confirmar" variant="secondary" onPress={() => void updateRecordStatus(record, 'CONFIRMED')} loading={actionId === `record-${record.id}-CONFIRMED`} />
                  <AppButton label="Manual" variant="secondary" onPress={() => void updateRecordStatus(record, 'MANUAL')} loading={actionId === `record-${record.id}-MANUAL`} />
                  <AppButton label="Rejeitar" variant="secondary" onPress={() => void updateRecordStatus(record, 'REJECTED')} loading={actionId === `record-${record.id}-REJECTED`} />
                </View>
              </AppCard>
            ))}
          </>
        )}

        {tab === 'requests' && (
          <>
            <AppCard>
              <Text style={styles.itemTitle}>Solicitações</Text>
              <Text style={styles.itemText}>Revise ajustes e justificativas abertas pelos colaboradores.</Text>
              <View style={styles.filterRow}>
                {requestStatusOptions.map((option) => (
                  <Pressable key={option} onPress={() => setRequestStatus(option)} style={[styles.filterChip, requestStatus === option && styles.filterChipActive]}>
                    <Text style={styles.filterChipText}>{option === 'ALL' ? 'Todos' : option}</Text>
                  </Pressable>
                ))}
              </View>
              <AppButton label="Atualizar solicitações" variant="secondary" onPress={() => void loadRequests()} />
            </AppCard>

            {requests.map((item) => (
              <AppCard key={item.id}>
                <Text style={styles.itemTitle}>{item.employee.name}</Text>
                <Text style={styles.metaText}>{item.requestType} • {item.status}</Text>
                <Text style={styles.metaText}>{formatShortDate(item.referenceDate)} {item.requestedTime ? `• ${item.requestedTime}` : ''}</Text>
                <Text style={styles.itemText}>{item.description}</Text>
                {item.status === 'OPEN' ? (
                  <View style={styles.actionsGrid}>
                    <AppButton label="Aprovar" variant="secondary" onPress={() => void reviewRequest(item, 'APPROVED')} loading={actionId === `request-${item.id}-APPROVED`} />
                    <AppButton label="Reprovar" variant="secondary" onPress={() => void reviewRequest(item, 'REJECTED')} loading={actionId === `request-${item.id}-REJECTED`} />
                  </View>
                ) : null}
              </AppCard>
            ))}
          </>
        )}

        {tab === 'devices' && (
          <>
            <AppCard>
              <Text style={styles.itemTitle}>Dispositivos pendentes</Text>
              <Text style={styles.itemText}>A fila já exibe somente o último dispositivo logado de cada funcionário para autorizar ou recusar.</Text>
              <AppButton label="Atualizar dispositivos" variant="secondary" onPress={() => void loadDevices()} />
            </AppCard>

            {devices.map((device) => (
              <AppCard key={device.id}>
                <Text style={styles.itemTitle}>{device.employee.name}</Text>
                <Text style={styles.metaText}>{device.employee.employeeCode} • {device.employee.role}</Text>
                <Text style={styles.itemText}>{device.deviceName} • {device.platform}</Text>
                <Text style={styles.metaText}>Solicitado em {formatDate(device.createdAt)}</Text>
                <View style={styles.actionsGrid}>
                  <AppButton label="Autorizar dispositivo" variant="secondary" onPress={() => void authorizeDevice(device)} loading={actionId === `device-${device.id}-authorize`} />
                  <AppButton label="Recusar dispositivo" variant="secondary" onPress={() => void rejectDevice(device)} loading={actionId === `device-${device.id}-reject`} />
                </View>
              </AppCard>
            ))}
          </>
        )}
      </ScrollView>


      <Modal visible={daySheetModalVisible} animationType="fade" transparent onRequestClose={() => setDaySheetModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <AppCard style={styles.modalCard}>
            <Text style={styles.itemTitle}>Editar folha do dia</Text>
            <Text style={styles.itemText}>Defina corretamente a data, o horário de entrada, início de intervalo, fim de intervalo e saída do funcionário selecionado.</Text>

            <TextInput
              value={daySheetForm.date}
              onChangeText={(value) => setDaySheetForm((prev) => ({ ...prev, date: value }))}
              placeholder="AAAA-MM-DD"
              placeholderTextColor={colors.textSoft}
              style={styles.input}
            />

            <View style={styles.rowGap}>
              <TextInput value={daySheetForm.entry} onChangeText={(value) => setDaySheetForm((prev) => ({ ...prev, entry: value }))} placeholder="Entrada" placeholderTextColor={colors.textSoft} style={[styles.input, styles.halfInput]} />
              <TextInput value={daySheetForm.exit} onChangeText={(value) => setDaySheetForm((prev) => ({ ...prev, exit: value }))} placeholder="Saída" placeholderTextColor={colors.textSoft} style={[styles.input, styles.halfInput]} />
            </View>

            <View style={styles.rowGap}>
              <TextInput value={daySheetForm.breakStart} onChangeText={(value) => setDaySheetForm((prev) => ({ ...prev, breakStart: value }))} placeholder="Início intervalo" placeholderTextColor={colors.textSoft} style={[styles.input, styles.halfInput]} />
              <TextInput value={daySheetForm.breakEnd} onChangeText={(value) => setDaySheetForm((prev) => ({ ...prev, breakEnd: value }))} placeholder="Fim intervalo" placeholderTextColor={colors.textSoft} style={[styles.input, styles.halfInput]} />
            </View>

            <TextInput
              value={daySheetForm.notes}
              onChangeText={(value) => setDaySheetForm((prev) => ({ ...prev, notes: value }))}
              placeholder="Observação do ajuste diário"
              placeholderTextColor={colors.textSoft}
              style={[styles.input, styles.textArea]}
              multiline
            />

            <View style={styles.actionsWrap}>
              <AppButton label="Salvar folha do dia" onPress={() => void saveDaySheet()} loading={actionId === 'day-sheet-save'} />
              <AppButton label="Cancelar" variant="secondary" onPress={() => setDaySheetModalVisible(false)} />
            </View>
          </AppCard>
        </View>
      </Modal>

      <Modal visible={employeeModalVisible} animationType="fade" transparent onRequestClose={() => setEmployeeModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <AppCard style={styles.modalCard}>
            <Text style={styles.itemTitle}>{employeeForm.id ? 'Editar funcionário' : 'Novo funcionário'}</Text>
            <Text style={styles.itemText}>No app do colaborador, o PIN continuará igual à matrícula cadastrada.</Text>
            <TextInput value={employeeForm.name} onChangeText={(value) => setEmployeeForm((prev) => ({ ...prev, name: value }))} placeholder="Nome completo" placeholderTextColor={colors.textSoft} style={styles.input} />
            <TextInput value={employeeForm.employeeCode} onChangeText={(value) => setEmployeeForm((prev) => ({ ...prev, employeeCode: value.replace(/\D/g, '').slice(0, 12) }))} placeholder="Matrícula" placeholderTextColor={colors.textSoft} keyboardType="number-pad" style={styles.input} />
            <TextInput value={employeeForm.role} onChangeText={(value) => setEmployeeForm((prev) => ({ ...prev, role: value }))} placeholder="Cargo" placeholderTextColor={colors.textSoft} style={styles.input} />
            <TextInput value={employeeForm.department} onChangeText={(value) => setEmployeeForm((prev) => ({ ...prev, department: value }))} placeholder="Setor" placeholderTextColor={colors.textSoft} style={styles.input} />
            <View style={styles.filterRow}>
              {statusOptions.map((option) => (
                <Pressable key={option} onPress={() => setEmployeeForm((prev) => ({ ...prev, status: option }))} style={[styles.filterChip, employeeForm.status === option && styles.filterChipActive]}>
                  <Text style={styles.filterChipText}>{option}</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.actionsWrap}>
              <AppButton label={employeeForm.id ? 'Salvar alterações' : 'Cadastrar'} onPress={() => void saveEmployee()} loading={actionId === 'employee-save'} />
              <AppButton label="Cancelar" variant="secondary" onPress={() => setEmployeeModalVisible(false)} />
            </View>
          </AppCard>
        </View>
      </Modal>
    </MatrixScaffold>
  );
}

function SummaryCard({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  return (
    <View style={styles.summaryCard}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: 'transparent' },
  content: { padding: 18, gap: 16, paddingBottom: 24 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#000000', borderWidth: 1, borderColor: colors.neonBlueStrong,
  },
  topTextWrap: { flex: 1, gap: 4 },
  itemTitle: { color: colors.text, fontSize: 18, fontWeight: '900' },
  itemSubTitle: { color: colors.textMuted, fontSize: 14 },
  itemText: { color: colors.textMuted, fontSize: 14, lineHeight: 22 },
  metaText: { color: colors.textSoft, fontSize: 13, lineHeight: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  summaryCard: {
    width: '48%', borderRadius: 20, padding: 16, gap: 8,
    backgroundColor: '#000000', borderWidth: 1, borderColor: colors.neonBlueStrong,
  },
  summaryLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  summaryValue: { color: colors.text, fontSize: 26, fontWeight: '900' },
  actionsWrap: { gap: 10 },
  actionsGrid: { gap: 10 },
  tabWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tabChip: {
    borderRadius: 999, borderWidth: 1, borderColor: colors.neonBlueStrong, backgroundColor: '#000000',
    paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  tabChipActive: { shadowColor: colors.primary, shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } },
  tabChipText: { color: colors.text, fontSize: 13, fontWeight: '800' },
  input: {
    minHeight: 54, borderRadius: 18, borderWidth: 1, borderColor: colors.neonBlueStrong, backgroundColor: '#000000',
    paddingHorizontal: 16, color: colors.text, fontSize: 15,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  rowGap: { flexDirection: 'row', gap: 10 },
  halfInput: { flex: 1 },
  employeeMain: { flex: 1, gap: 4 },
  badgeNeutral: {
    borderRadius: 999, borderWidth: 1, borderColor: colors.neonBlueStrong, backgroundColor: '#000000',
    alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 8,
  },
  badgeText: { color: colors.text, fontSize: 12, fontWeight: '800' },
  employeePills: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  employeePill: {
    borderRadius: 999, borderWidth: 1, borderColor: colors.neonBlueStrong, backgroundColor: '#000000',
    paddingHorizontal: 12, paddingVertical: 10,
  },
  employeePillActive: { shadowColor: colors.primary, shadowOpacity: 0.26, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } },
  employeePillText: { color: colors.text, fontSize: 13, fontWeight: '800' },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  filterChip: {
    borderRadius: 999, borderWidth: 1, borderColor: colors.neonBlueStrong, backgroundColor: '#000000',
    paddingHorizontal: 12, paddingVertical: 10,
  },
  filterChipActive: { shadowColor: colors.primary, shadowOpacity: 0.24, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
  filterChipText: { color: colors.text, fontSize: 12, fontWeight: '800' },
  scaleList: { gap: 12 },
  scaleCard: {
    borderRadius: 18, borderWidth: 1, borderColor: colors.neonBlueStrong, backgroundColor: '#000000',
    padding: 14, gap: 10,
  },
  scaleTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  toggleChip: {
    borderRadius: 999, borderWidth: 1, borderColor: colors.neonBlueStrong, backgroundColor: '#000000',
    paddingHorizontal: 12, paddingVertical: 8,
  },
  toggleChipActive: { shadowColor: colors.primary, shadowOpacity: 0.22, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
  toggleChipText: { color: colors.text, fontSize: 12, fontWeight: '800' },
  textArea: { minHeight: 110, textAlignVertical: 'top', paddingTop: 14 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.58)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#000000' },
});
