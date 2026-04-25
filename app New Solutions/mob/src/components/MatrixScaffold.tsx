import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { MatrixRainBackground } from './MatrixRainBackground';

type Props = ViewProps & {
  children: React.ReactNode;
  overlayOpacity?: number;
};

export function MatrixScaffold({ children, style, overlayOpacity = 0.24, ...props }: Props) {
  return (
    <View style={[styles.root, style]} {...props}>
      <MatrixRainBackground />
      <View style={[styles.overlay, { backgroundColor: `rgba(0,0,0,${overlayOpacity})` }]} />
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#020202',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  content: {
    flex: 1,
  },
});
