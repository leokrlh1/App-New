import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { MatrixScaffold } from './MatrixScaffold';
import { colors } from '../theme/colors';

export function BootSplash() {
  const pulse = useRef(new Animated.Value(0.92)).current;
  const fade = useRef(new Animated.Value(0.2)).current;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.92,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    const fadeLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(fade, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(fade, {
          toValue: 0.2,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    pulseLoop.start();
    fadeLoop.start();
    return () => {
      pulseLoop.stop();
      fadeLoop.stop();
    };
  }, [fade, pulse]);

  return (
    <MatrixScaffold overlayOpacity={0.76}>
      <View style={styles.container}>
        <Animated.View style={[styles.logoWrap, { transform: [{ scale: pulse }] }]}>
          <Text style={styles.logoText}>NP</Text>
        </Animated.View>
        <Text style={styles.title}>Acesso Ponto</Text>
        <Text style={styles.subtitle}>Preparando o acesso seguro com PIN, dispositivo local e autenticação biométrica/credencial do aparelho.</Text>
        <View style={styles.loaderTrack}>
          <Animated.View style={[styles.loaderBar, { opacity: fade }]} />
        </View>
      </View>
    </MatrixScaffold>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 16,
  },
  logoWrap: {
    width: 96,
    height: 96,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neonBlueSoft,
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
  },
  logoText: {
    color: colors.text,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '900',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
  },
  loaderTrack: {
    width: '78%',
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(16,23,32,0.88)',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  loaderBar: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.primary,
  },
});
