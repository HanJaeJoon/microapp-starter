// 스타터 예시 화면(복리 계산기). kit 모듈 전체(theme/tokens/ui/chart/currency/prefs/share/ads)를 실제로 호출한다.
import { getLocales } from 'expo-localization';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NumberField } from '@/components/NumberField';
import { ResultSummary } from '@/components/ResultSummary';
import { YearChips } from '@/components/YearChips';

import AdBanner from '@/kit/ads/AdBanner';
import {
  shouldRequestAds,
  showPrivacyOptions,
  useAdsConsentResult,
  usePrivacyOptionsRequired,
} from '@/kit/ads/consent';
import { ThemedLineChart } from '@/kit/chart/ThemedLineChart';
import { formatCurrency, resolveTargetCurrency } from '@/kit/currency';
import { BrandCard } from '@/kit/share/BrandCard';
import {
  captureCard,
  saveImageToLibrary,
  shareImage,
  useShareAvailability,
} from '@/kit/share/capture';
import { brandTones, useBrandTones, useThemeColors } from '@/kit/theme';
import { motion, opacity, radius, space, typography } from '@/kit/tokens';
import { Button } from '@/kit/ui/Button';
import { Card } from '@/kit/ui/Card';

import { BRANDING, THEME_OVERRIDES } from '@/lib/branding';
import {
  initCalc,
  setField,
  setInputs,
  yearTickLabels,
  yearlySeries,
  type CalcState,
} from '@/lib/calculator';
import { appLocale, deviceCurrencyCode, t } from '@/lib/i18n';
import {
  DEFAULT_INPUTS,
  formatInputDisplay,
  isDefaultInputs,
  type InputField,
} from '@/lib/inputs';
import { inputPrefs } from '@/lib/prefs';
import { useDebounced } from '@/lib/useDebounced';

// 기기 지역 통화로 표기한다. USD 지역이거나 통화를 알 수 없으면 USD.
const DISPLAY_CURRENCY = resolveTargetCurrency(deviceCurrencyCode) ?? 'USD';
const MONEY_UNIT = moneyUnit();

// 태블릿에서 입력란과 차트가 화면 끝까지 늘어나지 않게 하는 본문 최대 폭
const MAX_CONTENT_WIDTH = 600;

// 글자 배율로 나눈 폭이 이보다 좁으면 금액 입력란과 공유 버튼을 세로로 쌓고 큰 글자를 한 단계 줄인다
const NARROW_WIDTH = 360;

// 결과는 live region이라 바로 바꾸면 글자를 칠 때마다 전체 문장을 읽는다
const ANNOUNCE_DELAY_MS = 1000;

// BrandCard의 기본 폭(360)에서 좌우 패딩(24)을 뺀 내용 폭
const SHARE_CONTENT_WIDTH = 360 - 24 * 2;

// appLocale은 지역이 빠져 es-MX처럼 점을 쓰는 지역을 구분하지 못하므로 기기 설정을 직접 본다
const DECIMAL_SEPARATOR = getLocales()[0]?.decimalSeparator === ',' ? ',' : '.';

// 공유 이미지는 다크 모드와 무관하게 같은 색으로 나가야 한다
const SHARE_TONES = brandTones(BRANDING.brandColor, 'light');

const EASE_OUT = cubicBezier(...motion.easeOut);

type Inputs = Record<InputField, string>;

export default function Index() {
  const colors = useThemeColors(THEME_OVERRIDES);
  const [savedInputs, setSavedInputs] = useState<Inputs | null>(null);

  useEffect(() => {
    let cancelled = false;
    inputPrefs.load().then((saved) => {
      if (!cancelled) setSavedInputs(saved ?? DEFAULT_INPUTS);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 기본값 결과가 잠깐 보였다가 저장값 결과로 바뀌지 않게, 읽기 전에는 배경만 둔다
  if (!savedInputs) return <View style={[styles.screen, { backgroundColor: colors.background }]} />;
  return <Calculator initialInputs={savedInputs} />;
}

function Calculator({ initialInputs }: { initialInputs: Inputs }) {
  const colors = useThemeColors(THEME_OVERRIDES);
  const tones = useBrandTones(BRANDING.brandColor, [
    colors.card,
    colors.background,
    colors.buttonBg,
  ]);
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const canShare = useShareAvailability();

  // _layout 이 시작 시 호출한 ensureAdsConsent() 의 결과를 구독한다.
  // 판정 전에는 null 이라 배너를 렌더하지 않는다.
  const consent = useAdsConsentResult();
  const privacyOptionsRequired = usePrivacyOptionsRequired();

  const [calc, setCalc] = useState(() => initCalc(initialInputs, DECIMAL_SEPARATOR));
  // 되돌리기로 돌아갈 상태. 오류 중이었어도 그때 보이던 결과까지 돌아오도록 통째로 둔다
  const [beforeReset, setBeforeReset] = useState<CalcState | null>(null);
  const [exporting, setExporting] = useState(false);

  const cardRef = useRef<View>(null);
  const principalRef = useRef<TextInput>(null);
  const monthlyRef = useRef<TextInput>(null);
  const rateRef = useRef<TextInput>(null);
  const yearsRef = useRef<TextInput>(null);

  const { inputs, errors, valid, stale, incomplete, overflow } = calc;

  // 지우다 만 값이나 틀린 값을 저장하면 다음 실행의 첫 화면이 오류로 시작한다
  useEffect(() => {
    if (!stale) inputPrefs.save(inputs);
  }, [inputs, stale]);

  const changeField = (field: InputField) => (text: string) => {
    setBeforeReset(null);
    setCalc((prev) => setField(prev, field, text, DECIMAL_SEPARATOR));
  };

  const reset = () => {
    setBeforeReset(calc);
    setCalc(setInputs(calc, DEFAULT_INPUTS, DECIMAL_SEPARATOR));
  };

  const undoReset = (previous: CalcState) => {
    setBeforeReset(null);
    setCalc(previous);
  };

  const narrow = width / fontScale < NARROW_WIDTH;
  const contentWidth = Math.min(width - space.lg * 2, MAX_CONTENT_WIDTH);
  const moneyFieldStyle = narrow ? styles.fieldFull : styles.fieldHalf;

  // 결과가 입력과 맞지 않는 이유. 값을 지우고 새로 쓰는 중에는 깜빡이지 않게 띄우지 않는다
  const problem = overflow ? t('heroOverflow') : stale && !incomplete ? t('heroStale') : null;
  const heroLabel = t('heroLabel', { years: valid?.values.years });
  const emptyText = overflow ? t('heroOverflow') : t('heroEmpty');
  const heroAccessibilityLabel = useDebounced(
    !valid
      ? emptyText
      : (problem ??
          [
            heroLabel,
            money(valid.result.finalBalance),
            `${t('totalContributed')} ${money(valid.result.totalContributed)}`,
            `${t('totalInterest')} ${money(valid.result.totalInterest)}`,
          ].join(', ')),
    ANNOUNCE_DELAY_MS
  );

  const points = valid ? yearlySeries(valid) : [];

  const onShare = async () => {
    try {
      const uri = await captureCard(cardRef);
      await shareImage(uri);
    } catch {
      Alert.alert(t('shareFailTitle'), t('shareFailBody'), [{ text: t('ok') }]);
    }
  };

  const onSave = async () => {
    try {
      const uri = await captureCard(cardRef);
      // kit 은 'saved' | 'denied' 만 돌려준다. 안내 문구는 앱이 번역해 띄운다.
      const outcome = await saveImageToLibrary(uri);
      if (outcome === 'denied') {
        Alert.alert(t('deniedTitle'), t('deniedBody'), [{ text: t('ok') }]);
        return;
      }
      Alert.alert(t('savedTitle'), t('savedBody'), [{ text: t('ok') }]);
    } catch {
      Alert.alert(t('shareFailTitle'), t('shareFailBody'), [{ text: t('ok') }]);
    }
  };

  // 연타하면 캡처와 공유 시트가 겹쳐 뜨므로 하나가 끝날 때까지 두 버튼을 잠근다.
  // try/finally 문은 React Compiler가 최적화를 건너뛰므로 Promise의 finally를 쓴다.
  const runExport = (task: () => Promise<void>) => {
    setExporting(true);
    task().finally(() => setExporting(false));
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      // 하단 인셋은 _layout이 처리하지 않아 스크롤 끝이 내비게이션 바에 가린다
      contentContainerStyle={[styles.content, { paddingBottom: space.xxl + insets.bottom }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      <View style={styles.column}>
        <Text
          accessibilityRole="header"
          style={[typography.headline, narrow && styles.titleNarrow, { color: colors.text }]}
        >
          {t('title')}
        </Text>

        <View
          accessible
          accessibilityLabel={heroAccessibilityLabel}
          accessibilityLiveRegion="polite"
          style={[styles.hero, { backgroundColor: tones.primary }]}
        >
          {valid ? (
            <ResultSummary
              label={problem ?? heroLabel}
              result={valid.result}
              money={money}
              tones={tones}
              width={contentWidth - space.lg * 2}
              amountSize={narrow ? 30 : undefined}
              dimmed={problem !== null}
            />
          ) : (
            <Text style={[typography.body, { color: tones.onPrimary }]}>{emptyText}</Text>
          )}
        </View>

        <View style={styles.inputs}>
          <View style={styles.fields}>
            <NumberField
              ref={principalRef}
              label={t('principalLabel')}
              value={inputs.principal}
              formatValue={formatMoneyInput}
              onChangeText={changeField('principal')}
              error={errors.principal}
              {...MONEY_UNIT}
              unitLabel={DISPLAY_CURRENCY}
              returnKeyType="next"
              onSubmitEditing={() => monthlyRef.current?.focus()}
              colors={colors}
              tones={tones}
              style={moneyFieldStyle}
            />
            <NumberField
              ref={monthlyRef}
              label={t('monthlyLabel')}
              value={inputs.monthlyContribution}
              formatValue={formatMoneyInput}
              onChangeText={changeField('monthlyContribution')}
              error={errors.monthlyContribution}
              {...MONEY_UNIT}
              unitLabel={DISPLAY_CURRENCY}
              returnKeyType="next"
              onSubmitEditing={() => rateRef.current?.focus()}
              colors={colors}
              tones={tones}
              style={moneyFieldStyle}
            />
            <NumberField
              ref={rateRef}
              label={t('rateLabel')}
              value={inputs.annualRatePercent}
              onChangeText={changeField('annualRatePercent')}
              error={errors.annualRatePercent}
              suffix="%"
              returnKeyType="next"
              onSubmitEditing={() => yearsRef.current?.focus()}
              colors={colors}
              tones={tones}
              style={styles.fieldHalf}
            />
            <NumberField
              ref={yearsRef}
              label={t('yearsLabel')}
              value={inputs.years}
              onChangeText={changeField('years')}
              error={errors.years}
              suffix={t('yearsUnit')}
              unitLabel={t('yearsUnitLong')}
              returnKeyType="done"
              onSubmitEditing={() => Keyboard.dismiss()}
              colors={colors}
              tones={tones}
              style={styles.fieldHalf}
            />
          </View>
          <YearChips
            value={inputs.years}
            onSelect={changeField('years')}
            colors={colors}
            tones={tones}
          />
          {(beforeReset || !isDefaultInputs(inputs)) && (
            <Button
              title={beforeReset ? t('undo') : t('reset')}
              variant="text"
              tones={tones}
              onPress={() => (beforeReset ? undoReset(beforeReset) : reset())}
              style={styles.resetButton}
            />
          )}
        </View>

        {valid && (
          <Animated.View
            style={{
              opacity: problem ? opacity.dimmed : 1,
              transitionProperty: 'opacity',
              transitionDuration: motion.base,
              transitionTimingFunction: EASE_OUT,
            }}
          >
            <Card colors={colors}>
              <View style={styles.chartHeader}>
                <Text accessibilityRole="header" style={[typography.title, { color: colors.text }]}>
                  {t('chartTitle')}
                </Text>
                <View style={styles.legend}>
                  <LegendItem
                    label={t('chartBalance')}
                    color={BRANDING.brandColor}
                    textColor={colors.subtext}
                  />
                  <LegendItem
                    label={t('totalContributed')}
                    color={colors.faint}
                    dashed
                    textColor={colors.subtext}
                  />
                </View>
              </View>
              {/*
                yAxisSuffix 는 y축(금액)에 붙는다. x축 단위(년)를 여기 주면
                "50436.5년" 처럼 금액 뒤에 년이 붙는다. x축 단위는 카드 제목으로 알린다.
              */}
              <View
                accessible
                accessibilityRole="image"
                accessibilityLabel={
                  problem ??
                  `${t('chartBalance')} ${money(valid.result.finalBalance)}, ${t('totalContributed')} ${money(valid.result.totalContributed)}`
                }
              >
                <ThemedLineChart
                  labels={yearTickLabels(valid.values.years)}
                  values={points.map((p) => p.balance)}
                  extraSeries={[
                    { values: points.map((p) => p.contributed), color: colors.faint, dashed: true },
                  ]}
                  width={Math.max(contentWidth - space.lg * 2, 240)}
                  decimalPlaces={0}
                  locale={appLocale}
                  brandColor={BRANDING.brandColor}
                  colors={colors}
                  style={styles.chart}
                  hideDots
                  hideVerticalLines
                  // 점 없는 곡선 보간은 연도마다 물결친다
                  straight
                  fromZero
                  roundYAxis
                />
              </View>
            </Card>
          </Animated.View>
        )}

        {valid && (
          <View style={[styles.shareRow, narrow && styles.shareColumn]}>
            {canShare && (
              <Button
                title={t('share')}
                tones={tones}
                disabled={exporting || stale}
                onPress={() => runExport(onShare)}
                style={!narrow && styles.shareButton}
              />
            )}
            <Button
              title={t('save')}
              variant={canShare ? 'tonal' : 'filled'}
              tones={tones}
              disabled={exporting || stale}
              onPress={() => runExport(onSave)}
              style={!narrow && styles.shareButton}
            />
          </View>
        )}

        {/*
          UMP 가 "광고 개인 설정" 진입점을 요구하는 지역(EEA/UK 등)에서만 노출된다.
          그 외 지역에서는 privacyOptionsRequirementStatus 가 NOT_REQUIRED 라 숨는다.
        */}
        {privacyOptionsRequired && (
          <Button
            title={t('privacyOptions')}
            variant="text"
            tones={tones}
            onPress={() => showPrivacyOptions()}
            style={styles.privacyButton}
          />
        )}
      </View>

      {/* 동의 판정이 끝나기 전에는 배너를 요청하지 않는다 */}
      <AdBanner
        productionUnitId={BRANDING.adBannerUnitId ?? undefined}
        enabled={shouldRequestAds(consent)}
      />

      {/* 공유 카드는 화면 밖에 렌더링해 두고 캡처한다 */}
      {valid && (
        <View
          style={styles.offscreen}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <BrandCard
            ref={cardRef}
            brandColor={SHARE_TONES.primary}
            appName={BRANDING.appName}
            footerText={t('shareFooter', {
              principal: money(valid.values.principal),
              monthly: money(valid.values.monthlyContribution),
              rate: String(valid.values.annualRatePercent).replace('.', DECIMAL_SEPARATOR),
            })}
          >
            <View style={styles.shareSummary}>
              <ResultSummary
                label={heroLabel}
                result={valid.result}
                money={money}
                tones={SHARE_TONES}
                width={SHARE_CONTENT_WIDTH}
              />
            </View>
          </BrandCard>
        </View>
      )}
    </ScrollView>
  );
}

function LegendItem({
  label,
  color,
  dashed = false,
  textColor,
}: {
  label: string;
  color: string;
  dashed?: boolean;
  textColor: string;
}) {
  return (
    <View style={styles.legendItem}>
      <View style={styles.legendLine}>
        <View style={[styles.legendStroke, { backgroundColor: color }]} />
        {dashed && <View style={[styles.legendStroke, { backgroundColor: color }]} />}
      </View>
      <Text style={[typography.caption, { color: textColor }]}>{label}</Text>
    </View>
  );
}

function money(amount: number): string {
  return formatCurrency(amount, appLocale, DISPLAY_CURRENCY);
}

function formatMoneyInput(raw: string): string {
  return formatInputDisplay(raw, DECIMAL_SEPARATOR);
}

/** 금액 입력란의 통화 기호. 그 언어의 금액 표기에서 기호가 놓이는 쪽에 붙인다. */
function moneyUnit(): { prefix: string } | { suffix: string } {
  try {
    const parts = new Intl.NumberFormat(appLocale, {
      style: 'currency',
      currency: DISPLAY_CURRENCY,
    }).formatToParts(0);
    const currencyAt = parts.findIndex((part) => part.type === 'currency');
    const symbol = parts[currencyAt].value;
    return currencyAt > parts.findIndex((part) => part.type === 'integer')
      ? { suffix: symbol }
      : { prefix: symbol };
  } catch {
    // Hermes의 Intl 구현에 formatToParts가 없으면 통화 코드로 대신한다
    return { prefix: DISPLAY_CURRENCY };
  }
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: space.lg,
    gap: space.xl,
  },
  // 광고 배너는 화면 폭으로 그려지므로 최대 폭은 content가 아니라 본문에만 준다
  column: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    gap: space.xl,
  },
  titleNarrow: {
    fontSize: 24,
    lineHeight: 32,
  },
  // 가로는 아래 카드와 글자 축을 맞추고, 세로만 큰 금액이 답답하지 않게 lg와 xl 사이로 넓힌다
  hero: {
    paddingHorizontal: space.lg,
    paddingVertical: 20,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
  },
  inputs: {
    gap: space.md,
  },
  fields: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: space.md,
    rowGap: space.lg,
  },
  // 50%로 주면 열 간격 때문에 한 줄에 둘이 들어가지 않는다. 남는 폭은 flexGrow가 똑같이 나눈다
  fieldHalf: {
    flexGrow: 1,
    flexBasis: '40%',
  },
  fieldFull: {
    flexBasis: '100%',
  },
  // text 버튼의 안쪽 여백만큼 당겨 글자 끝을 입력란 오른쪽 끝에 맞추고, 위아래가 빈 띠로 보이지 않게 한다
  resetButton: {
    alignSelf: 'flex-end',
    marginRight: -space.md,
    marginVertical: -space.sm,
  },
  chartHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: space.md,
    rowGap: space.xs,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: space.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  // 조각이 하나면 실선, 둘이면 점선이다. 6과 4는 ThemedLineChart의 점선 간격과 같다
  legendLine: {
    flexDirection: 'row',
    gap: 4,
    width: 16,
  },
  legendStroke: {
    flex: 1,
    height: 2,
  },
  // chart-kit이 y축 라벨 왼쪽에 남기는 여백을 줄여 카드 제목과 줄을 맞춘다
  chart: {
    marginLeft: -space.sm,
  },
  shareRow: {
    flexDirection: 'row',
    gap: space.md,
  },
  shareColumn: {
    flexDirection: 'column',
  },
  shareButton: {
    flex: 1,
  },
  privacyButton: {
    alignSelf: 'center',
  },
  offscreen: {
    position: 'absolute',
    left: -9999,
    top: 0,
  },
  shareSummary: {
    marginBottom: space.xl,
  },
});
