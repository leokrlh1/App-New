
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../components/AppButton';
import { AppCard } from '../components/AppCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { colors } from '../theme/colors';
import type { EmployeeSession, RequestType } from '../types/api';

const requestOptions: Array<{ value: RequestType; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { value: 'FORGOT_PUNCH', label: 'Esqueci de bater ponto', icon: 'alert-circle-outline' },
  { value: 'TIME_ADJUSTMENT', label: 'Correção de horário', icon: 'create-outline' },
  { value: 'LATE_JUSTIFICATION', label: 'Justificar atraso', icon: 'time-outline' },
  { value: 'EXTERNAL_WORK', label: 'Trabalho externo', icon: 'briefcase-outline' },
  { value: 'APP_ISSUE', label: 'Problema no app', icon: 'phone-portrait-outline' },
];

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function hourString() {
  const date = new Date();
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function RequestsScreen({
  session,
  services,
}: {
  session: EmployeeSession;
  services: {
    sendAdjustmentRequest: (token: string, input: { requestType: RequestType; referenceDate: string; requestedTime?: string; description: string }) => Promise<any>;
  };
}) {
  const [requestType, setRequestType] = useState<RequestType>('FORGOT_PUNCH');
  const [referenceDate, setReferenceDate] = useState(todayString());
  const [requestedTime, setRequestedTime] = useState(hourString());
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const selectedLabel = useMemo(() => requestOptions.find((item) => item.value === requestType)?.label ?? requestType, [requestType]);

  const handleSubmit = async () => {
    if (!description.trim()) {
      Alert.alert('Descrição obrigatória', 'Explique o motivo da solicitação para continuar.');
      return;
    }

    try {
      setLoading(true);
      await services.sendAdjustmentRequest(session.token, {
        requestType,
        referenceDate,
        requestedTime,
        description,
      });
      setDescription('');
      Alert.alert('Solicitação enviada', `Sua solicitação de "${selectedLabel}" foi enviada com sucesso.`);
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível enviar a solicitação.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <ScreenHeader eyebrow="Exceções e ajustes" title="Solicitações" subtitle="Abra ajustes e justificativas com uma interface mais organizada e premium." />

      <AppCard>
        <Text style={styles.label}>Tipo de solicitação</Text>
        <View style={styles.optionGrid}>
          {requestOptions.map((option) => {
            const selected = option.value === requestType;
            return (
              <Pressable
                key={option.value}
                onPress={() => setRequestType(option.value)}
                style={[styles.optionCard, selected && styles.optionCardSelected]}
              >
                <Ionicons name={option.icon} size={18} color={selected ? '#0A0A0A' : colors.text} />
                <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </AppCard>

      <AppCard>
        <Text style={styles.label}>Data de referência</Text>
        <TextInput
          value={referenceDate}
          onChangeText={setReferenceDate}
          placeholder="2026-04-22"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />

        <Text style={styles.label}>Horário desejado</Text>
        <TextInput
          value={requestedTime}
          onChangeText={setRequestedTime}
          placeholder="08:00"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />

        <Text style={styles.label}>Descrição</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Explique o que aconteceu..."
          placeholderTextColor={colors.textMuted}
          multiline
          style={[styles.input, styles.textArea]}
        />

        <AppButton label="Enviar solicitação" onPress={handleSubmit} loading={loading} />
        <Text style={styles.footerHint}>A solicitação será enviada para análise no backend já conectado ao app.</Text>
      </AppCard>
    </ScrollView>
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
    paddingBottom: 24,
  },
  label: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 14,
  },
  optionGrid: {
    gap: 10,
  },
  optionCard: {
    borderRadius: 18,
    padding: 14,
    gap: 8,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionCardSelected: {
    backgroundColor: '#000000',
    borderColor: colors.neonBlueStrong,
  },
  optionLabel: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 14,
  },
  optionLabelSelected: {
    color: colors.text,
  },
  input: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#000000',
    color: colors.text,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  textArea: {
    minHeight: 120,
    paddingTop: 14,
    textAlignVertical: 'top',
  },
  footerHint: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
});
