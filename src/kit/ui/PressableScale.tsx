import React, { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { motion, opacity } from '../tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const EASE_OUT = cubicBezier(...motion.easeOut);

export type PressableScaleProps = Omit<PressableProps, 'style'> & {
  /** 함수형 style은 받지 않는다. `transform`/`opacity`는 눌림 피드백이 덮어쓴다. */
  style?: StyleProp<ViewStyle>;
};

export function PressableScale({
  style,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const [pressed, setPressed] = useState(false);
  const reducedMotion = useReducedMotion();
  const active = pressed && !disabled;

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        setPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        onPressOut?.(event);
      }}
      style={[
        style,
        {
          opacity: disabled ? opacity.disabled : active && reducedMotion ? 0.8 : 1,
          transform: [{ scale: active && !reducedMotion ? 0.97 : 1 }],
          // 칩처럼 선택 색이 바뀌는 호출자가 ViewStyle만으로 색 전환을 얻도록 배경색도 포함한다
          transitionProperty: ['transform', 'opacity', 'backgroundColor'],
          transitionDuration: [motion.fast, motion.fast, motion.base],
          transitionTimingFunction: EASE_OUT,
        },
      ]}
    />
  );
}
