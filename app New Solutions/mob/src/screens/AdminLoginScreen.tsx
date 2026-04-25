import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../components/AppButton';
import { AppCard } from '../components/AppCard';
import { MatrixScaffold } from '../components/MatrixScaffold';
import { ScreenHeader } from '../components/ScreenHeader';
import { colors } from '../theme/colors';
import type { AdminLoginInput, AdminSession } from '../types/api';
import { requireLocalDeviceAuth } from '../lib/localAuth';

type Services = {
  authenticateAdmin: (input: AdminLoginInput) => Promise<AdminSession>;
  completeAdminSignIn: (session: AdminSession) => Promise<void>;
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function AdminLoginScreen({ services, onBack }: { services: Services; onBack: () => void }) {
  const [email, setEmail] = useState('admin@newpoint.local');
  const [password, setPassword] = useState('123456');
  const [loading, setLoading] = useState(false);
  const [authStep, setAuthStep] = useState('');

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Campos obrigatórios', 'Informe e-mail e senha para acessar como administrador.');
      return;
    }

    try {
      setLoading(true);
      setAuthStep('Validando segurança do aparelho');
      await requireLocalDeviceAuth({ promptMessage: 'Confirme a identidade do administrador' });
      await wait(180);
      setAuthStep('Validando credenciais do administrador');
      await wait(220);
      const session = await services.authenticateAdmin({ email, password });
      setAuthStep('Carregando acesso administrativo');
      await wait(420);
      await services.completeAdminSignIn(session);
    } catch (error) {
      Alert.alert('Falha no login admin', error instanceof Error ? error.message : 'Não foi possível acessar como administrador.');
      setAuthStep('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <MatrixScaffold overlayOpacity={0.56}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.select({ ios: 'padding', default: undefined })}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.topRow}>
            <Pressable onPress={onBack} style={styles.backButton}>
              <Ionicons name="arrow-back" size={18} color="#F8FAFC" />
            </Pressable>
          </View>

          <View style={styles.brandBlock}>
            <View style={styles.brandMarkWrap}>
              <Ionicons name="shield-checkmark-outline" size={28} color="#F8FAFC" />
            </View>
            <ScreenHeader
              eyebrow="New Solutions"
              title="Acesso administrativo"
              subtitle="Entre com e-mail e senha de administrador. Antes do acesso, o app exige autenticação segura do próprio aparelho."
            />
          </View>

          <AppCard style={[styles.loginCard, styles.loginGlow]}>
            <View style={[styles.securityBanner, styles.securityBannerGlow]}>
              <Ionicons name="warning-outline" size={16} color="#F8FAFC" />
              <Text style={styles.securityBannerText}>Área administrativa protegida por e-mail, senha e autenticação segura do aparelho.</Text>
            </View>
            <Text style={styles.sectionTitle}>Login admin</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="E-mail"
              placeholderTextColor="rgba(255,255,255,0.38)"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              style={styles.input}
            />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Senha"
              placeholderTextColor="rgba(255,255,255,0.38)"
              secureTextEntry
              style={styles.input}
            />
            <AppButton label="Entrar como admin" onPress={handleLogin} loading={loading} style={[styles.loginButton, styles.loginButtonGlow]} />
            <View style={[styles.infoStrip, styles.infoStripGlow]}>
              <Ionicons name="shield-outline" size={15} color="rgba(255,255,255,0.82)" />
              <Text style={styles.infoStripText}>{authStep || 'Use esta entrada para controle administrativo pelo celular.'}</Text>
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
    paddingVertical: 28,
    gap: 18,
    justifyContent: 'center',
  },
  topRow: {
    position: 'absolute',
    top: 26,
    left: 24,
    zIndex: 4,
  },
  backButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
  },
  brandBlock: {
    gap: 16,
    alignItems: 'center',
    marginTop: 18,
  },
  brandMarkWrap: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
  },
  loginCard: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 360,
    paddingVertical: 18,
    paddingHorizontal: 16,
    backgroundColor: '#000000',
    borderColor: colors.neonBlueStrong,
    gap: 14,
  },
  loginGlow: {
    shadowColor: colors.primary,
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
  },
  securityBannerGlow: {
    shadowColor: colors.secondaryAccent,
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  infoStripGlow: {
    shadowColor: colors.primary,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  securityBanner: {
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
  securityBannerText: {
    flex: 1,
    color: colors.text,
    fontSize: 12,
    lineHeight: 18,
  },
  sectionTitle: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  input: {
    minHeight: 54,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
    backgroundColor: '#000000',
    paddingHorizontal: 16,
    color: '#F8FAFC',
    fontSize: 15,
  },
  loginButton: {
    minHeight: 56,
  },
  loginButtonGlow: {
    shadowColor: colors.primary,
    shadowOpacity: 0.24,
    shadowRadius: 16,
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
