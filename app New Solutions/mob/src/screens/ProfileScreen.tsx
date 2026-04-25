import React, { useMemo } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../components/AppButton';
import { AppCard } from '../components/AppCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { colors } from '../theme/colors';
import type { EmployeeSession } from '../types/api';

export function ProfileScreen({
  session,
  services,
}: {
  session: EmployeeSession;
  services: {
    deviceId?: string;
    signOut: () => Promise<void>;
  };
}) {
  const tokenPreview = useMemo(() => `${session.token.slice(0, 12)}...${session.token.slice(-8)}`, [session.token]);

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <ScreenHeader eyebrow="Conta e acesso" title="Perfil" subtitle="Acesso protegido por PIN obrigatório em toda entrada do app." />

      <AppCard>
        <View style={styles.profileTop}>
          <View style={styles.avatar}>
            <Ionicons name="person-outline" size={24} color={colors.text} />
          </View>
          <View style={styles.profileTextWrap}>
            <Text style={styles.itemTitle}>{session.employee.name}</Text>
            <Text style={styles.itemSubTitle}>{session.employee.role}</Text>
          </View>
        </View>

        <View style={styles.metaGrid}>
          <MetaItem icon="card-outline" label="Matrícula" value={session.employee.employeeCode} />
          <MetaItem icon="shield-checkmark-outline" label="Dispositivo" value={session.device.authorized ? 'Autorizado' : 'Pendente'} />
        </View>
      </AppCard>

      <AppCard>
        <Text style={styles.itemTitle}>Segurança</Text>
        <View style={styles.infoBlock}>
          <Text style={styles.infoLabel}>Política de acesso</Text>
          <Text style={styles.infoValue}>PIN obrigatório sempre que o colaborador abrir o app.</Text>
        </View>
        <View style={styles.infoBlock}>
          <Text style={styles.infoLabel}>Device local</Text>
          <Text style={styles.infoValue}>{services.deviceId ?? 'Não identificado'}</Text>
        </View>
        <View style={styles.infoBlock}>
          <Text style={styles.infoLabel}>Plataforma</Text>
          <Text style={styles.infoValue}>{Platform.OS}</Text>
        </View>
        <View style={styles.infoBlockLast}>
          <Text style={styles.infoLabel}>Token da sessão</Text>
          <Text style={styles.infoValue}>{tokenPreview}</Text>
        </View>
      </AppCard>

      <AppCard>
        <Text style={styles.itemTitle}>Sessão</Text>
        <Text style={styles.itemText}>Use este botão para sair e voltar à tela de PIN.</Text>
        <AppButton label="Sair do app" variant="danger" onPress={() => void services.signOut()} />
      </AppCard>
    </ScrollView>
  );
}

function MetaItem({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.metaCard}>
      <Ionicons name={icon} size={18} color={colors.text} />
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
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
    paddingBottom: 24,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
  },
  profileTextWrap: {
    flex: 1,
    gap: 4,
  },
  itemTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900',
  },
  itemSubTitle: {
    color: colors.textMuted,
    fontSize: 14,
  },
  itemText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  metaGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  metaCard: {
    flex: 1,
    borderRadius: 18,
    padding: 14,
    gap: 8,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
  },
  metaLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  metaValue: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  infoBlock: {
    gap: 4,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  infoBlockLast: {
    gap: 4,
  },
  infoLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  infoValue: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
});
