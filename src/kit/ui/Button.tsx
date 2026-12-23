import React from 'react';
import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import type { BrandTones } from '../theme';
import { radius, size, space, typography } from '../tokens';
import { PressableScale } from './PressableScale';

export function Button({
  title,
  onPress,
  variant = 'filled',
  tones,
  disabled = false,
  style,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => void;
  variant?: 'filled' | 'tonal' | 'text';
  tones: BrandTones;
  disabled?: boolean;
  /** 레이아웃 조정용. 마지막에 병합한다. */
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const isText = variant === 'text';
  const tonal = { backgroundColor: tones.container, color: tones.onContainer };
  const { backgroundColor, color } = {
    // 흐려진 primary는 활성 tonal 버튼처럼 보여서 비활성은 tonal 색으로 그린다
    filled: disabled ? tonal : { backgroundColor: tones.primary, color: tones.onPrimary },
    tonal,
    text: { backgroundColor: undefined, color: tones.accent },
  }[variant];

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.base, isText ? styles.text : styles.solid, { backgroundColor }, style]}
    >
      <Text style={[isText ? styles.textTitle : typography.bodyStrong, styles.title, { color }]}>
        {title}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    paddingVertical: space.sm,
  },
  solid: { minHeight: size.control, paddingHorizontal: space.xl },
  text: { minHeight: size.touch, paddingHorizontal: space.md },
  textTitle: { ...typography.label, fontWeight: '600' },
  title: { textAlign: 'center' },
});
