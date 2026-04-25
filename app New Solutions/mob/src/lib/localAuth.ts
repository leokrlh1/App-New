
import * as LocalAuthentication from 'expo-local-authentication';

type LocalAuthOptions = {
  promptMessage: string;
  cancelLabel?: string;
};

function mapError(error?: string) {
  switch (error) {
    case 'user_cancel':
    case 'system_cancel':
    case 'app_cancel':
      return 'Autenticação cancelada.';
    case 'not_enrolled':
      return 'Configure impressão digital, rosto ou senha do aparelho para continuar.';
    case 'not_available':
      return 'Este aparelho não oferece autenticação segura compatível.';
    case 'lockout':
    case 'temporary_lockout':
      return 'Autenticação temporariamente bloqueada. Tente novamente em instantes.';
    case 'passcode_not_set':
      return 'Configure uma senha de bloqueio no aparelho para continuar.';
    default:
      return 'Não foi possível validar a autenticação segura do aparelho.';
  }
}

export async function requireLocalDeviceAuth(options: LocalAuthOptions) {
  const hasHardware = await LocalAuthentication.hasHardwareAsync();

  if (!hasHardware) {
    throw new Error('Este aparelho não possui autenticação segura disponível.');
  }

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: options.promptMessage,
    cancelLabel: options.cancelLabel ?? 'Cancelar',
    disableDeviceFallback: false,
  });

  if (!result.success) {
    throw new Error(mapError(result.error));
  }

  return true;
}
