import { useId, useState, type RefObject } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { useStatusColors, type BrandTones, type ThemeColors } from '@/kit/theme';
import { motion, radius, size, space, tabularNums, typography } from '@/kit/tokens';

import { BRANDING } from '@/lib/branding';
import { t } from '@/lib/i18n';
import type { InputError } from '@/lib/inputs';

// props.ref로 읽으면 React Compiler가 렌더 중 ref 접근으로 보고 컴파일을 포기하므로 따로 꺼낸다
export function NumberField({
  ref,
  label,
  value,
  formatValue,
  onChangeText,
  error,
  prefix,
  suffix,
  unitLabel = prefix ?? suffix,
  returnKeyType,
  onSubmitEditing,
  colors,
  tones,
  style,
}: {
  ref: RefObject<TextInput | null>;
  label: string;
  value: string;
  /** 포커스가 없을 때 보일 표기. 편집 중에 바꾸면 커서가 튀므로 포커스되면 원래 값을 보인다. */
  formatValue?: (value: string) => string;
  onChangeText: (value: string) => void;
  error?: InputError;
  prefix?: string;
  suffix?: string;
  /** 스크린 리더가 읽을 단위. 화면의 단위가 기호나 줄임말일 때 준다. */
  unitLabel?: string;
  returnKeyType: 'next' | 'done';
  onSubmitEditing: () => void;
  colors: ThemeColors;
  tones: BrandTones;
  style?: StyleProp<ViewStyle>;
}) {
  const labelId = useId();
  const [focused, setFocused] = useState(false);
  const status = useStatusColors();
  const reducedMotion = useReducedMotion();

  const errorText = error && t(error === 'years' ? 'errorYears' : 'errorNonNegative');
  // 값을 지우고 새로 쓰는 동안에는 화면에 오류를 띄우지 않는다
  const showError = error !== undefined && !(focused && value.trim() === '');
  const borderColor = showError ? status.error : focused ? BRANDING.brandColor : colors.faint;

  return (
    <View style={style}>
      <Text
        nativeID={labelId}
        // Android는 accessibilityLabelledBy에서 첫 요소만 쓰므로 단위를 라벨 이름에 합친다
        accessibilityLabel={unitLabel ? `${label}, ${unitLabel}` : label}
        style={[
          typography.label,
          styles.label,
          { color: showError ? status.error : focused ? tones.accent : colors.subtext },
        ]}
      >
        {label}
      </Text>
      {/* 단위 글자를 눌러도 입력이 시작되게 한다. Pressable은 별도 포커스 대상이 되고 Enter를 가로채 쓰지 않는다 */}
      <View
        onStartShouldSetResponder={() => true}
        onResponderRelease={() => ref.current?.focus()}
        style={[
          styles.box,
          {
            backgroundColor: colors.card,
            borderColor,
            // 테두리 색만 바뀌면 포커스를 알아보기 어려워, 레이아웃에 영향이 없는 그림자로 두 배 두껍게 보이게 한다
            boxShadow: focused ? `0 0 0 1.5px ${borderColor}` : undefined,
          },
        ]}
      >
        {prefix !== undefined && <Unit text={prefix} color={colors.subtext} />}
        <TextInput
          ref={ref}
          style={[styles.input, { color: colors.text }]}
          value={focused || !formatValue ? value : formatValue(value)}
          onChangeText={onChangeText}
          keyboardType="decimal-pad"
          inputMode="decimal"
          returnKeyType={returnKeyType}
          // 기본값은 제출 뒤 blur라 다음 입력란으로 옮긴 포커스가 풀린다
          submitBehavior="submit"
          onSubmitEditing={onSubmitEditing}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          // accessibilityLabel을 주면 TalkBack이 입력값 대신 라벨만 읽는다
          accessibilityLabelledBy={labelId}
          accessibilityHint={errorText}
        />
        {suffix !== undefined && <Unit text={suffix} color={colors.subtext} />}
      </View>
      {/* Android는 새로 생긴 live region을 읽지 않을 수 있어 빈 래퍼를 늘 두고 안의 글자만 바꾼다 */}
      <View accessibilityLiveRegion="polite" collapsable={false}>
        {showError && (
          <Animated.Text
            entering={reducedMotion ? undefined : FadeIn.duration(motion.fast)}
            style={[typography.footnote, styles.errorText, { color: status.error }]}
          >
            {errorText}
          </Animated.Text>
        )}
      </View>
    </View>
  );
}

function Unit({ text, color }: { text: string; color: string }) {
  return (
    <Text aria-hidden style={[typography.body, { color }]}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: space.xs,
  },
  // 테두리 폭은 상태와 무관하게 고정해 포커스나 오류에서 레이아웃이 흔들리지 않게 한다
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: size.control,
    paddingHorizontal: space.md,
    borderWidth: 1.5,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
  // lineHeight를 주면 한 줄 입력란의 글자가 위아래로 치우치므로 크기만 가져온다
  input: {
    ...tabularNums,
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    padding: 0,
    fontSize: typography.body.fontSize,
    // 포커스는 바깥 상자가 표시하므로 web 기본 외곽선을 끈다. RN 타입에는 web 전용 값 'none'이 없다
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  // 빈 래퍼가 간격을 먹지 않게 여백을 글자 쪽에 둔다
  errorText: {
    marginTop: space.xs,
  },
});
