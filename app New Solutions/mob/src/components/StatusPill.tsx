import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

const map: Record<string, { label: string; backgroundColor: string; borderColor: string; textColor?: string }> = {
  WORKING: { label: 'Trabalhando', backgroundColor: colors.neonGreenSoft, borderColor: colors.neonGreenStrong, textColor: colors.secondaryAccentStrong },
  FINISHED: { label: 'Encerrado', backgroundColor: colors.neonBlueSoft, borderColor: colors.neonBlueStrong, textColor: colors.primaryStrong },
  BREAK: { label: 'Em intervalo', backgroundColor: 'rgba(255,224,138,0.10)', borderColor: 'rgba(255,224,138,0.24)', textColor: colors.warning },
  ON_BREAK: { label: 'Em intervalo', backgroundColor: 'rgba(255,224,138,0.10)', borderColor: 'rgba(255,224,138,0.24)', textColor: colors.warning },
  PENDING: { label: 'Pendente', backgroundColor: colors.neonBlueSoft, borderColor: colors.neonBlueStrong, textColor: colors.primaryStrong },
};

export function StatusPill({ value }: { value?: string }) {
  const current = map[value ?? ''] ?? {
    label: value ?? 'Sem status',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderColor: 'rgba(255,255,255,0.12)',
    textColor: colors.text,
  };

  return (
    <View style={[styles.container, { backgroundColor: current.backgroundColor, borderColor: current.borderColor }]}>
      <Text style={[styles.label, { color: current.textColor }]}>{current.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  label: {
    fontWeight: '900',
    fontSize: 13,
  },
});
