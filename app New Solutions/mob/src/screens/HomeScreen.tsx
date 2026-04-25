
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, Easing, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../components/AppButton';
import { AppCard } from '../components/AppCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatusPill } from '../components/StatusPill';
import { colors } from '../theme/colors';
import { requireLocalDeviceAuth } from '../lib/localAuth';
import type { EmployeeSession, RecordType, TimeRecord, TodayResponse } from '../types/api';

const typeLabel: Record<RecordType, string> = {
  CLOCK_IN: 'Iniciar expediente',
  BREAK_START: 'Iniciar intervalo',
  BREAK_END: 'Voltar do intervalo',
  CLOCK_OUT: 'Encerrar expediente',
};

const shortTypeLabel: Record<RecordType, string> = {
  CLOCK_IN: 'Entrada',
  BREAK_START: 'Intervalo',
  BREAK_END: 'Retorno',
  CLOCK_OUT: 'Saída',
};

const typeIcon: Record<RecordType, keyof typeof Ionicons.glyphMap> = {
  CLOCK_IN: 'play-outline',
  BREAK_START: 'cafe-outline',
  BREAK_END: 'refresh-outline',
  CLOCK_OUT: 'stop-outline',
};

type Services = {
  fetchToday: (token: string) => Promise<TodayResponse>;
  registerTimeRecord: (token: string, input: { type: RecordType; latitude: number; longitude: number; notes?: string }) => Promise<any>;
};

function formatRecordTime(record?: TimeRecord) {
  const raw = record?.recordedAtServer ?? record?.createdAt;
  if (!raw) return '--';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function statusLabel(status?: string) {
  switch (status) {
    case 'WORKING':
      return 'Em expediente';
    case 'ON_BREAK':
      return 'Em intervalo';
    case 'FINISHED':
      return 'Encerrado';
    default:
      return status ?? 'Sem status';
  }
}

function formatDuration(milliseconds?: number) {
  const totalSeconds = Math.max(0, Math.floor((milliseconds ?? 0) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
}

export function HomeScreen({
  session,
  services,
  onOpenRequests,
  onOpenHistory,
  onOpenProfile,
}: {
  session: EmployeeSession;
  services: Services;
  onOpenRequests: () => void;
  onOpenHistory: () => void;
  onOpenProfile: () => void;
}) {
  const [today, setToday] = useState<TodayResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [sendingType, setSendingType] = useState<RecordType | null>(null);
  const [liveWorkedMs, setLiveWorkedMs] = useState(0);
  const pulse = useRef(new Animated.Value(1)).current;

  const loadToday = useCallback(async () => {
    try {
      setLoading(true);
      const response = await services.fetchToday(session.token);
      setToday(response);
      setLiveWorkedMs(response.workedTime?.milliseconds ?? 0);
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível buscar o dia atual.');
    } finally {
      setLoading(false);
    }
  }, [services, session.token]);

  useEffect(() => {
    void loadToday();
  }, [loadToday]);

  useEffect(() => {
    setLiveWorkedMs(today?.workedTime?.milliseconds ?? 0);
  }, [today?.workedTime?.milliseconds]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (today?.currentStatus === 'WORKING') {
      interval = setInterval(() => {
        setLiveWorkedMs((value) => value + 1000);
      }, 1000);
    } else {
      setLiveWorkedMs(today?.workedTime?.milliseconds ?? 0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [today?.currentStatus, today?.workedTime?.milliseconds]);

  useEffect(() => {
    const sync = setInterval(() => {
      void loadToday();
    }, 15000);

    return () => clearInterval(sync);
  }, [loadToday]);

  useEffect(() => {
    const hasActions = Boolean(today?.nextAllowedTypes?.length);
    if (!hasActions) {
      pulse.stopAnimation();
      pulse.setValue(1);
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.03,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    animation.start();
    return () => {
      animation.stop();
    };
  }, [today?.nextAllowedTypes, pulse]);

  const latestRecord = useMemo<TimeRecord | undefined>(() => today?.records?.[today.records.length - 1], [today]);
  const recentRecords = useMemo(() => (today?.records ?? []).slice(-3).reverse(), [today?.records]);

  const handleRegister = async (type: RecordType) => {
    try {
      setSendingType(type);
      await requireLocalDeviceAuth({ promptMessage: 'Confirme sua identidade para registrar o ponto' });
      const permission = await Location.requestForegroundPermissionsAsync();

      if (!permission.granted) {
        Alert.alert('Permissão necessária', 'Ative a localização para registrar o ponto.');
        return;
      }

      const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      await services.registerTimeRecord(session.token, {
        type,
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
        notes: typeLabel[type],
      });
      await loadToday();
      Alert.alert('Ponto registrado', `${typeLabel[type]} concluído com sucesso.`);
    } catch (error) {
      Alert.alert('Falha no registro', error instanceof Error ? error.message : 'Não foi possível registrar o ponto.');
    } finally {
      setSendingType(null);
    }
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void loadToday()} tintColor={colors.primary} />}
    >
      <ScreenHeader
        eyebrow="Painel do colaborador"
        title={`Olá, ${session.employee.name.split(' ')[0]}`}
        subtitle="Home premium com interface translúcida, matrix mais visível no fundo e ações animadas conectadas ao backend."
      />

      <AppCard style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={styles.heroTopLeft}>
            <View style={styles.heroBadge}>
              <Ionicons name="sparkles-outline" size={14} color={colors.primary} />
              <Text style={styles.heroBadgeText}>Resumo ao vivo</Text>
            </View>
            <Text style={styles.heroTitle}>Resumo do expediente</Text>
            <Text style={styles.heroSubtitle}>{session.employee.role} • matrícula {session.employee.employeeCode}</Text>
          </View>
          <StatusPill value={today?.currentStatus} />
        </View>

        <View style={styles.metricsGrid}>
          <View style={styles.metricTileLarge}>
            <Text style={styles.metricLabel}>Horas trabalhadas</Text>
            <Text style={styles.metricValueLarge}>{formatDuration(liveWorkedMs)}</Text>
            <Text style={styles.metricHint}>{statusLabel(today?.currentStatus)}</Text>
          </View>

          <View style={styles.metricStack}>
            <View style={styles.metricTileSmall}>
              <Ionicons name="time-outline" size={16} color={colors.textMuted} />
              <Text style={styles.metricLabel}>Último registro</Text>
              <Text style={styles.metricValue}>{latestRecord ? shortTypeLabel[latestRecord.type] : '--'}</Text>
              <Text style={styles.metricHint}>{formatRecordTime(latestRecord)}</Text>
            </View>

            <View style={styles.metricTileSmall}>
              <Ionicons name="flash-outline" size={16} color={colors.textMuted} />
              <Text style={styles.metricLabel}>Próximas ações</Text>
              <Text style={styles.metricValue}>{today?.nextAllowedTypes?.length ?? 0}</Text>
              <Text style={styles.metricHint}>Liberadas agora</Text>
            </View>
          </View>
        </View>
      </AppCard>

      <AppCard>
        <Text style={styles.cardTitle}>Registrar ponto</Text>
        <Text style={styles.cardSubtitle}>Os botões abaixo seguem a ordem que o backend liberou para o funcionário. Cada registro exige autenticação segura do aparelho.</Text>

        {today?.nextAllowedTypes?.length ? (
          <View style={styles.actionList}>
            {today.nextAllowedTypes.map((type) => (
              <Animated.View key={type} style={{ transform: [{ scale: pulse }] }}>
                <View style={styles.actionItem}>
                  <View style={styles.actionIconWrap}>
                    <Ionicons name={typeIcon[type]} size={18} color={colors.primary} />
                  </View>
                  <View style={styles.actionTextWrap}>
                    <Text style={styles.actionTitle}>{typeLabel[type]}</Text>
                    <Text style={styles.actionMeta}>Segue a sequência validada pelo backend.</Text>
                  </View>
                  <View style={styles.actionButtonWrap}>
                    <AppButton
                      label="Registrar"
                      onPress={() => void handleRegister(type)}
                      loading={sendingType === type}
                    />
                  </View>
                </View>
              </Animated.View>
            ))}
          </View>
        ) : (
          <Text style={styles.emptyText}>Nenhuma ação disponível agora. O expediente do dia já foi encerrado.</Text>
        )}
      </AppCard>


      <AppCard>
        <Text style={styles.cardTitle}>Ações rápidas</Text>
        <Text style={styles.cardSubtitle}>Acesso direto para as áreas principais do app.</Text>

        <View style={styles.shortcutGrid}>
          <ShortcutCard icon="time-outline" label="Folha" subtitle="Veja e baixe o mês atual" onPress={onOpenHistory} />
          <ShortcutCard icon="document-text-outline" label="Solicitações" subtitle="Ajustes e justificativas" onPress={onOpenRequests} />
          <ShortcutCard icon="person-outline" label="Perfil" subtitle="Sessão e URL da API" onPress={onOpenProfile} fullWidth />
        </View>
      </AppCard>

      <AppCard>
        <Text style={styles.cardTitle}>Últimas movimentações</Text>
        <Text style={styles.cardSubtitle}>Prévia dos registros mais recentes recebidos do backend.</Text>

        {recentRecords.length ? (
          <View style={styles.timelineList}>
            {recentRecords.map((record, index) => (
              <View key={record.id ?? `${record.type}-${index}`} style={styles.timelineItem}>
                <View style={styles.timelineDotWrap}>
                  <Ionicons name={typeIcon[record.type]} size={15} color="#0B0B0B" />
                </View>
                <View style={styles.timelineTextWrap}>
                  <Text style={styles.timelineTitle}>{shortTypeLabel[record.type] ?? record.type}</Text>
                  <Text style={styles.timelineMeta}>{formatRecordTime(record)} • {record.status ?? 'CONFIRMED'}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.emptyText}>Nenhum registro retornado para hoje até o momento.</Text>
        )}
      </AppCard>
    </ScrollView>
  );
}

function ShortcutCard({
  icon,
  label,
  subtitle,
  onPress,
  fullWidth,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle: string;
  onPress: () => void;
  fullWidth?: boolean;
}) {
  return (
    <View style={[styles.shortcutCardWrap, fullWidth && styles.shortcutFullWidth]}>
      <View style={styles.shortcutCard}>
        <View style={styles.shortcutIconWrap}>
          <Ionicons name={icon} size={18} color={colors.primary} />
        </View>
        <Text style={styles.shortcutTitle}>{label}</Text>
        <Text style={styles.shortcutSubtitle}>{subtitle}</Text>
        <AppButton label="Abrir" variant="secondary" onPress={onPress} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    padding: 18,
    gap: 16,
    paddingBottom: 28,
  },
  heroCard: {
    backgroundColor: '#000000',
    borderColor: colors.borderStrong,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  heroTopLeft: {
    flex: 1,
    gap: 6,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
  },
  heroBadgeText: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
  },
  heroSubtitle: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  metricTileLarge: {
    flex: 1.15,
    borderRadius: 22,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
    padding: 16,
    gap: 8,
  },
  metricStack: {
    flex: 1,
    gap: 12,
  },
  metricTileSmall: {
    flex: 1,
    borderRadius: 22,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 6,
    minHeight: 92,
  },
  metricLabel: {
    color: colors.textSoft,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  metricValueLarge: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  metricValue: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  metricHint: {
    color: colors.textSoft,
    fontSize: 12,
    lineHeight: 17,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
  },
  cardSubtitle: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 20,
  },
  shortcutGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  shortcutCardWrap: {
    width: '48%',
  },
  shortcutFullWidth: {
    width: '100%',
  },
  shortcutCard: {
    borderRadius: 20,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 10,
  },
  shortcutIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
  },
  shortcutTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  shortcutSubtitle: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  actionList: {
    gap: 10,
  },
  actionItem: {
    borderRadius: 20,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 10,
  },
  actionIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
  },
  actionTextWrap: {
    gap: 4,
  },
  actionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  actionMeta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  actionButtonWrap: {
    marginTop: 2,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  timelineList: {
    gap: 12,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  timelineDotWrap: {
    width: 28,
    height: 28,
    borderRadius: 999,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineTextWrap: {
    flex: 1,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: 12,
  },
  timelineTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  timelineMeta: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 3,
  },
});
