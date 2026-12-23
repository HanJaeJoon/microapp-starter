import React from 'react';
import { StyleSheet, useColorScheme, View, type ViewProps } from 'react-native';
import type { ThemeColors } from '../theme';
import { radius, shadow, space } from '../tokens';

export function Card({
  colors,
  padded = true,
  style,
  ...rest
}: ViewProps & { colors: ThemeColors; /** 기본 true */ padded?: boolean }) {
  const isDark = useColorScheme() === 'dark';
  return (
    <View
      {...rest}
      style={[
        styles.card,
        { backgroundColor: colors.card },
        padded && styles.padded,
        isDark ? [styles.outlined, { borderColor: colors.border }] : styles.shadowed,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, borderCurve: 'continuous', gap: space.md },
  padded: { padding: space.lg },
  outlined: { borderWidth: StyleSheet.hairlineWidth },
  shadowed: { boxShadow: shadow.card },
});
