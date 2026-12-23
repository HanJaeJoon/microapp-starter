import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';

import type { BrandTones } from '@/kit/theme';
import { motion, opacity, radius, space, tabularNums, typography } from '@/kit/tokens';

import { contributedPercent } from '@/lib/calculator';
import type { CompoundResult } from '@/lib/compound';
import { appLocale, t } from '@/lib/i18n';

const EASE_OUT = cubicBezier(...motion.easeOut);

// 이자 조각은 원금 조각과 같은 색을 옅게 깐다. 범례의 점도 같은 값을 써야 막대와 짝이 맞는다
const INTEREST_OPACITY = 0.5;

// 굵은 tabular 숫자 한 글자의 폭은 글자 크기의 약 0.6배다
const DIGIT_WIDTH_RATIO = 0.6;
const MIN_AMOUNT_SCALE = 0.6;

const PERCENT = new Intl.NumberFormat(appLocale, { style: 'percent', maximumFractionDigits: 0 });

/** 결과 라벨, 금액, 원금/이자 비율. `tones.primary` 배경 위에 그린다(화면 히어로와 공유 카드 공용). */
export function ResultSummary({
  label,
  result,
  money,
  tones,
  width,
  amountSize = typography.display.fontSize,
  dimmed = false,
}: {
  label: string;
  result: CompoundResult;
  money: (amount: number) => string;
  tones: BrandTones;
  /** 내용 영역의 폭. 긴 금액의 글자 크기를 정하는 데 쓴다. */
  width: number;
  amountSize?: number;
  /** 라벨만 또렷하게 두고 입력과 맞지 않는 숫자를 흐린다. */
  dimmed?: boolean;
}) {
  const { fontScale } = useWindowDimensions();
  const color = tones.onPrimary;
  const amount = money(result.finalBalance);
  // adjustsFontSizeToFit은 web에서 동작하지 않고 축소 한계도 있어 폭과 글자 수로 먼저 줄인다
  const fontSize = Math.max(
    (amountSize * MIN_AMOUNT_SCALE) / fontScale,
    Math.min(amountSize, width / (amount.length * DIGIT_WIDTH_RATIO * fontScale))
  );
  const contributed = contributedPercent(result);
  const contributedRounded = Math.round(contributed);
  const interestRounded = result.finalBalance > 0 ? 100 - contributedRounded : 0;

  return (
    <View style={styles.root}>
      <Text style={[typography.label, { color }]}>{label}</Text>
      <Animated.View
        style={[
          styles.root,
          {
            opacity: dimmed ? opacity.dimmed : 1,
            transitionProperty: 'opacity',
            transitionDuration: motion.base,
            transitionTimingFunction: EASE_OUT,
          },
        ]}
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={MIN_AMOUNT_SCALE}
          style={[typography.display, tabularNums, { color, fontSize, lineHeight: fontSize + 8 }]}
        >
          {amount}
        </Text>
        <View style={styles.bar}>
          {contributed > 0 && (
            <View style={[styles.segment, { flex: contributed, backgroundColor: color }]} />
          )}
          {contributed < 100 && (
            <View
              style={[
                styles.segment,
                { flex: 100 - contributed, backgroundColor: color, opacity: INTEREST_OPACITY },
              ]}
            />
          )}
        </View>
        {/* 퍼센트만 다음 줄에 남지 않게 줄바꿈 없는 공백으로 앞 단어에 묶는다 */}
        <View style={styles.stats}>
          <Stat
            label={`${t('totalContributed')}\u00A0${PERCENT.format(contributedRounded / 100)}`}
            value={money(result.totalContributed)}
            color={color}
          />
          <Stat
            label={`${t('totalInterest')}\u00A0${PERCENT.format(interestRounded / 100)}`}
            value={money(result.totalInterest)}
            color={color}
            dotOpacity={INTEREST_OPACITY}
          />
        </View>
      </Animated.View>
    </View>
  );
}

function Stat({
  label,
  value,
  color,
  dotOpacity = 1,
}: {
  label: string;
  value: string;
  color: string;
  dotOpacity?: number;
}) {
  return (
    <View style={styles.stat}>
      <View style={styles.statLabel}>
        <View style={[styles.dot, { backgroundColor: color, opacity: dotOpacity }]} />
        <Text style={[typography.caption, styles.statLabelText, { color }]}>{label}</Text>
      </View>
      {/* 넘침 직전의 수백 자리 금액이 카드를 세로로 늘리지 않게 두 줄에서 자른다 */}
      <Text numberOfLines={2} style={[typography.bodyStrong, tabularNums, { color }]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: space.sm,
  },
  // 틈이 있어야 진행률이 아니라 두 몫으로 나뉜 합계로 읽힌다
  bar: {
    flexDirection: 'row',
    gap: 2,
    height: 10,
    marginVertical: space.xs,
  },
  segment: {
    borderRadius: radius.full,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: space.md,
    rowGap: space.sm,
  },
  // 두 칸과 간격(252)이 320dp 화면의 히어로 내용 폭(256)에 들어가는 최소 폭
  stat: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 120,
  },
  statLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  statLabelText: {
    flexShrink: 1,
    fontWeight: '500',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
  },
});
