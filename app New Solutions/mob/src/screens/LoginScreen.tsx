import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../components/AppButton';
import { AppCard } from '../components/AppCard';
import { MatrixScaffold } from '../components/MatrixScaffold';
import { ScreenHeader } from '../components/ScreenHeader';
import { colors } from '../theme/colors';
import { APP_CONFIG } from '../config/app';
import { requireLocalDeviceAuth } from '../lib/localAuth';
import type { EmployeeLoginInput, EmployeeSession } from '../types/api';

type Services = {
  authenticate: (input: EmployeeLoginInput) => Promise<EmployeeSession>;
  completeSignIn: (session: EmployeeSession) => Promise<void>;
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function LoginScreen({ services, onOpenAdmin }: { services: Services; onOpenAdmin: () => void }) {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [authStep, setAuthStep] = useState('');

  const handleLogin = async () => {
    if (pin.trim().length < APP_CONFIG.minPinLength) {
      Alert.alert('PIN inválido', `Informe um PIN com no mínimo ${APP_CONFIG.minPinLength} dígitos.`);
      return;
    }

    try {
      setLoading(true);
      setAuthStep('Validando segurança do aparelho');
      await requireLocalDeviceAuth({ promptMessage: 'Confirme sua identidade para entrar' });
      await wait(180);
      setAuthStep('Validando PIN');
      const nextSession = await services.authenticate({ pin });
      await wait(180);
      setAuthStep('Verificando dispositivo');
      setAuthStep(nextSession.device.authorized ? 'Dispositivo validado' : 'Registrando dispositivo');
      await wait(320);
      setAuthStep(`Acesso liberado para ${nextSession.employee.name.split(' ')[0]}`);
      await wait(520);
      await services.completeSignIn(nextSession);
      setPin('');
    } catch (error) {
      Alert.alert('Falha no login', error instanceof Error ? error.message : 'Não foi possível entrar.');
      setAuthStep('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <MatrixScaffold overlayOpacity={0.10}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.select({ ios: 'padding', default: undefined })}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.topRow}>
            <Pressable onPress={onOpenAdmin} style={[styles.adminButton, styles.adminButtonGlow]}>
              <Ionicons name="shield-checkmark-outline" size={18} color="#F8FAFC" />
            </Pressable>
          </View>

          <View style={styles.brandBlock}>
            <View style={styles.brandRow}>
              <View style={styles.brandMarkWrap}>
                <Text style={styles.brandMark}>NS</Text>
              </View>
              <View style={[styles.brandTag, styles.brandTagBlue]}>
                <Text style={styles.brandTagText}>Tecnology New Solutions</Text>
              </View>
            </View>

            <ScreenHeader
              eyebrow="Empresa: LIFE"
              title="Acessar ponto"
              subtitle="Entre apenas com seu PIN. O dispositivo é verificado no acesso e o login é obrigatório sempre que o app for aberto."
            />
          </View>

          <AppCard style={[styles.loginCard, styles.loginCardGlow]}>
            <View style={styles.cardHeader}>
              <Text style={styles.sectionTitle}>PIN do funcionário</Text>
              <Text style={styles.sectionDescription}>Digite seu PIN com o teclado padrão do aparelho. O acesso admin fica no ícone do canto superior esquerdo.</Text>
            </View>

            <View style={[styles.inputWrap, styles.inputGlow]}>
              <Ionicons name="lock-closed-outline" size={18} color="rgba(255,255,255,0.72)" />
              <TextInput
                value={pin}
                onChangeText={(value) => setPin(value.replace(/\D/g, '').slice(0, APP_CONFIG.maxPinLength))}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={APP_CONFIG.maxPinLength}
                placeholder="Informe seu PIN"
                placeholderTextColor="rgba(255,255,255,0.34)"
                style={styles.pinInput}
                returnKeyType="done"
                onSubmitEditing={() => void handleLogin()}
              />
            </View>

            <AppButton label="Entrar" onPress={handleLogin} loading={loading} style={[styles.loginButton, styles.loginButtonGlow]} />

            <View style={[styles.infoStrip, styles.infoStripGreen]}>
              <Ionicons name="shield-checkmark-outline" size={15} color="rgba(255,255,255,0.82)" />
              <Text style={styles.infoStripText}>{authStep || 'Ao entrar, o app exige validação segura do aparelho, valida o PIN e verifica o dispositivo automaticamente.'}</Text>
            </View>
          </AppCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </MatrixScaffold>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 34,
    gap: 20,
    justifyContent: 'center',
  },
  topRow: {
    position: 'absolute',
    top: 26,
    left: 24,
    zIndex: 4,
  },
  adminButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
  },
  adminButtonGlow: {
    shadowColor: colors.primary,
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  brandBlock: {
    gap: 16,
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandMarkWrap: {
    width: 68,
    height: 68,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
  },
  brandTagBlue: {
    shadowColor: colors.primary,
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  brandMark: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  brandTag: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
  },
  brandTagText: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  loginCard: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 356,
    paddingVertical: 18,
    paddingHorizontal: 16,
    backgroundColor: '#000000',
    borderColor: colors.neonBlueStrong,
    gap: 14,
  },
  loginCardGlow: {
    shadowColor: colors.primary,
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
  },
  cardHeader: {
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  sectionDescription: {
    color: '#A1A1AA',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  inputWrap: {
    minHeight: 58,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
    backgroundColor: '#000000',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  inputGlow: {
    shadowColor: colors.primary,
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 0 },
  },
  pinInput: {
    flex: 1,
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 2.4,
  },
  loginButton: {
    minHeight: 56,
  },
  loginButtonGlow: {
    shadowColor: colors.primary,
    shadowOpacity: 0.26,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  },
  infoStripGreen: {
    shadowColor: colors.secondaryAccent,
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  infoStrip: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    borderRadius: 16,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  infoStripText: {
    flex: 1,
    color: colors.text,
    fontSize: 12,
    lineHeight: 18,
  },
});

