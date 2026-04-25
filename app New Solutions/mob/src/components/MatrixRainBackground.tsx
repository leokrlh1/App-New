import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

type ColumnConfig = {
  id: string;
  left: number;
  duration: number;
  delay: number;
  opacity: number;
  fontSize: number;
  text: string;
};

const glyphs = '01ABCDEFGHIJKLMNOPQRSTUVWXYZ#$%&*+-<>[]{}';
const columnWidth = 18;
const minDuration = 9000;
const durationSpread = 6500;

function randomFrom(source: string) {
  return source[Math.floor(Math.random() * source.length)] ?? '0';
}

function createColumnText(length: number) {
  return Array.from({ length }, () => randomFrom(glyphs)).join('\n');
}

export function MatrixRainBackground() {
  const { width, height } = useWindowDimensions();
  const columns = useMemo<ColumnConfig[]>(() => {
    const total = Math.max(12, Math.floor(width / columnWidth));

    return Array.from({ length: total }, (_, index) => ({
      id: `matrix-${index}`,
      left: index * columnWidth + Math.random() * 6,
      duration: minDuration + Math.random() * durationSpread,
      delay: Math.random() * 2800,
      opacity: 0.24 + Math.random() * 0.34,
      fontSize: 11 + Math.random() * 3,
      text: createColumnText(18 + Math.floor(Math.random() * 16)),
    }));
  }, [width]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={styles.base} />
      {columns.map((column) => (
        <MatrixColumn key={column.id} column={column} height={height} />
      ))}
      <View style={styles.topFade} />
      <View style={styles.bottomFade} />
    </View>
  );
}

function MatrixColumn({ column, height }: { column: ColumnConfig; height: number }) {
  const translateY = useRef(new Animated.Value(-height - 180)).current;

  useEffect(() => {
    const distance = height + 280;
    translateY.setValue(-height - 180);

    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(column.delay),
        Animated.timing(translateY, {
          toValue: distance,
          duration: column.duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ]),
      { resetBeforeIteration: true },
    );

    animation.start();

    return () => {
      animation.stop();
    };
  }, [column.delay, column.duration, height, translateY]);

  return (
    <Animated.View
      style={[
        styles.column,
        {
          left: column.left,
          opacity: column.opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <Text style={[styles.columnText, { fontSize: column.fontSize }]}>{column.text}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#020202',
  },
  column: {
    position: 'absolute',
    top: 0,
  },
  columnText: {
    color: '#F4F4F4',
    lineHeight: 12,
    letterSpacing: 1,
    fontWeight: '500',
    textShadowColor: 'rgba(255,255,255,0.18)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  topFade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 140,
    backgroundColor: 'rgba(2,2,2,0.24)',
  },
  bottomFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 160,
    backgroundColor: 'rgba(2,2,2,0.16)',
  },
});
