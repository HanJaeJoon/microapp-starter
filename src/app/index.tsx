import { getLocales } from 'expo-localization';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type Ref } from 'react';
import {
  Alert,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useColorScheme,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AdBanner from '@/kit/ads/AdBanner';
import {
  shouldRequestAds,
  showPrivacyOptions,
  useAdsConsentResult,
  usePrivacyOptionsRequired,
} from '@/kit/ads/consent';
import { ThemedLineChart } from '@/kit/chart/ThemedLineChart';
import { decimateLabels } from '@/kit/chart/decimateLabels';
import { formatCurrency, resolveTargetCurrency } from '@/kit/currency';
import { BrandCard } from '@/kit/share/BrandCard';
import {
  captureCard,
  saveImageToLibrary,
  shareImage,
  useShareAvailability,
} from '@/kit/share/capture';
import { useThemeColors } from '@/kit/theme';

import { BRANDING, THEME_OVERRIDES } from '@/lib/branding';
import { compoundSeries, yearEndPoints, type CompoundResult } from '@/lib/compound';
import { appLocale, deviceCurrencyCode, t } from '@/lib/i18n';
import { parseInputs, type InputError, type InputErrors, type InputField } from '@/lib/inputs';
import { inputPrefs } from '@/lib/prefs';

// 기기 지역 통화로 표기한다. USD 지역이거나 통화를 알 수 없으면 USD.
const DISPLAY_CURRENCY = resolveTargetCurrency(deviceCurrencyCode) ?? 'USD';

// 차트 x축 라벨이 겹치지 않는 최대 개수
const MAX_CHART_LABELS = 8;

// 이보다 많으면 점이 서로 겹치고 세로 격자가 빗살처럼 보인다
const MAX_CHART_DOTS = 24;

// 태블릿에서 입력란과 차트가 화면 끝까지 늘어나지 않게 하는 본문 최대 폭
const MAX_CONTENT_WIDTH = 600;

// appLocale은 지역이 빠져 es-MX처럼 점을 쓰는 지역을 구분하지 못하므로 기기 설정을 직접 본다
const DECIMAL_SEPARATOR = getLocales()[0]?.decimalSeparator === ',' ? ',' : '.';

const ERROR_COLORS = { light: '#B3261E', dark: '#F2B8B5' };

const DEFAULTS = {
  principal: '10000',
  monthlyContribution: '300',
  annualRatePercent: '5',
  years: '20',
};

export default function Index() {
  const colors = useThemeColors(THEME_OVERRIDES);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const canShare = useShareAvailability();

  // _layout 이 시작 시 호출한 ensureAdsConsent() 의 결과를 구독한다.
  // 판정 전에는 null 이라 배너를 렌더하지 않는다.
  const consent = useAdsConsentResult();
  const privacyOptionsRequired = usePrivacyOptionsRequired();

  const [principal, setPrincipal] = useState(DEFAULTS.principal);
  const [monthlyContribution, setMonthlyContribution] = useState(DEFAULTS.monthlyContribution);
  const [annualRatePercent, setAnnualRatePercent] = useState(DEFAULTS.annualRatePercent);
  const [years, setYears] = useState(DEFAULTS.years);
  const [hydrated, setHydrated] = useState(false);
  const [result, setResult] = useState<CompoundResult | null>(null);
  const [resultYears, setResultYears] = useState(0);
  const [errors, setErrors] = useState<InputErrors>({});
  const [exporting, setExporting] = useState(false);

  const cardRef = useRef<View>(null);
  const principalRef = useRef<TextInput>(null);
  const monthlyRef = useRef<TextInput>(null);
  const rateRef = useRef<TextInput>(null);
  const yearsRef = useRef<TextInput>(null);

  // 저장된 입력값 복원. setState 가 await 이후에 일어나므로 이펙트 동기 setState 가 아니다.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = await inputPrefs.load();
      if (cancelled) return;
      if (saved) {
        setPrincipal(saved.principal);
        setMonthlyContribution(saved.monthlyContribution);
        setAnnualRatePercent(saved.annualRatePercent);
        setYears(saved.years);
      }
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // 입력값 저장. 복원 완료 전에는 기본값으로 덮어쓰지 않는다.
  useEffect(() => {
    if (!hydrated) return;
    inputPrefs.save({ principal, monthlyContribution, annualRatePercent, years });
  }, [hydrated, principal, monthlyContribution, annualRatePercent, years]);

  const calculate = useCallback(() => {
    const parsed = parseInputs(
      { principal, monthlyContribution, annualRatePercent, years },
      DECIMAL_SEPARATOR
    );
    if (!parsed.ok) {
      setErrors(parsed.errors);
      const firstInvalidRef = parsed.errors.principal
        ? principalRef
        : parsed.errors.monthlyContribution
          ? monthlyRef
          : parsed.errors.annualRatePercent
            ? rateRef
            : yearsRef;
      firstInvalidRef.current?.focus();
      return;
    }
    setErrors({});
    setResult(compoundSeries(parsed.values));
    setResultYears(parsed.values.years);
    Keyboard.dismiss();
  }, [principal, monthlyContribution, annualRatePercent, years]);

  const clearError = (field: InputField) => setErrors((prev) => ({ ...prev, [field]: undefined }));

  const chart = useMemo(() => {
    if (!result) return null;
    const points = yearEndPoints(result);
    if (points.length < 2) return null;
    return {
      labels: decimateLabels(
        points.map((p) => String(p.month / 12)),
        MAX_CHART_LABELS
      ),
      values: points.map((p) => p.balance),
    };
  }, [result]);
  const denseChart = chart !== null && chart.values.length > MAX_CHART_DOTS;

  const money = useCallback(
    (amount: number) => formatCurrency(amount, appLocale, DISPLAY_CURRENCY),
    []
  );

  const onShare = useCallback(async () => {
    try {
      const uri = await captureCard(cardRef);
      await shareImage(uri);
    } catch {
      Alert.alert(t('shareFailTitle'), t('shareFailBody'), [{ text: t('ok') }]);
    }
  }, []);

  const onSave = useCallback(async () => {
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
  }, []);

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
      contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      <View style={styles.column}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {t('title')}
        </Text>
        <Text style={[styles.subtitle, { color: colors.subtext }]}>{t('subtitle')}</Text>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <NumberField
            ref={principalRef}
            label={t('principalLabel')}
            value={principal}
            onChangeText={(text) => {
              setPrincipal(text);
              clearError('principal');
            }}
            error={errors.principal}
            returnKeyType="next"
            onSubmitEditing={() => monthlyRef.current?.focus()}
            colors={colors}
          />
          <NumberField
            ref={monthlyRef}
            label={t('monthlyLabel')}
            value={monthlyContribution}
            onChangeText={(text) => {
              setMonthlyContribution(text);
              clearError('monthlyContribution');
            }}
            error={errors.monthlyContribution}
            returnKeyType="next"
            onSubmitEditing={() => rateRef.current?.focus()}
            colors={colors}
          />
          <NumberField
            ref={rateRef}
            label={t('rateLabel')}
            value={annualRatePercent}
            onChangeText={(text) => {
              setAnnualRatePercent(text);
              clearError('annualRatePercent');
            }}
            error={errors.annualRatePercent}
            returnKeyType="next"
            onSubmitEditing={() => yearsRef.current?.focus()}
            colors={colors}
          />
          <NumberField
            ref={yearsRef}
            label={t('yearsLabel')}
            value={years}
            onChangeText={(text) => {
              setYears(text);
              clearError('years');
            }}
            error={errors.years}
            returnKeyType="done"
            onSubmitEditing={calculate}
            colors={colors}
          />

          <TouchableOpacity
            style={[styles.button, { backgroundColor: BRANDING.brandColor }]}
            onPress={calculate}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>{t('calculate')}</Text>
          </TouchableOpacity>
        </View>

        {result && (
          <View
            accessibilityLiveRegion="polite"
            style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <SummaryRow
              label={t('finalBalance')}
              value={money(result.finalBalance)}
              colors={colors}
              emphasis
            />
            <SummaryRow
              label={t('totalContributed')}
              value={money(result.totalContributed)}
              colors={colors}
            />
            <SummaryRow
              label={t('totalInterest')}
              value={money(result.totalInterest)}
              colors={colors}
            />
          </View>
        )}

        {chart && (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text accessibilityRole="header" style={[styles.cardTitle, { color: colors.text }]}>
              {t('chartTitle')}
            </Text>
            {/*
              yAxisSuffix 는 y축(금액)에 붙는다. x축 단위(년)를 여기 주면
              "50436.5년" 처럼 금액 뒤에 년이 붙는다. x축 단위는 카드 제목으로 알린다.
            */}
            <View accessible accessibilityRole="image" accessibilityLabel={t('chartTitle')}>
              <ThemedLineChart
                labels={chart.labels}
                values={chart.values}
                width={Math.max(Math.min(width - 32, MAX_CONTENT_WIDTH) - 32, 240)}
                decimalPlaces={0}
                locale={appLocale}
                brandColor={BRANDING.brandColor}
                colors={colors}
                style={styles.chart}
                hideDots={denseChart}
                hideVerticalLines={denseChart}
                straight={denseChart}
              />
            </View>
          </View>
        )}

        {result && (
          <View style={styles.shareRow}>
            {canShare && (
              <TouchableOpacity
                style={[
                  styles.secondaryButton,
                  { borderColor: colors.border, backgroundColor: colors.buttonBg },
                  exporting && styles.buttonDisabled,
                ]}
                onPress={() => runExport(onShare)}
                disabled={exporting}
                accessibilityRole="button"
                accessibilityState={{ disabled: exporting }}
              >
                <Text style={[styles.secondaryButtonText, { color: colors.text }]}>{t('share')}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[
                styles.secondaryButton,
                { borderColor: colors.border, backgroundColor: colors.buttonBg },
                exporting && styles.buttonDisabled,
              ]}
              onPress={() => runExport(onSave)}
              disabled={exporting}
              accessibilityRole="button"
              accessibilityState={{ disabled: exporting }}
            >
              <Text style={[styles.secondaryButtonText, { color: colors.text }]}>{t('save')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/*
          UMP 가 "광고 개인 설정" 진입점을 요구하는 지역(EEA/UK 등)에서만 노출된다.
          그 외 지역에서는 privacyOptionsRequirementStatus 가 NOT_REQUIRED 라 숨는다.
        */}
        {privacyOptionsRequired && (
          <TouchableOpacity
            style={styles.privacyButton}
            onPress={() => showPrivacyOptions()}
            accessibilityRole="button"
          >
            <Text style={[styles.privacyButtonText, { color: colors.subtext }]}>
              {t('privacyOptions')}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* 동의 판정이 끝나기 전에는 배너를 요청하지 않는다 */}
      <AdBanner
        productionUnitId={BRANDING.adBannerUnitId ?? undefined}
        enabled={shouldRequestAds(consent)}
      />

      {/* 공유 카드는 화면 밖에 렌더링해 두고 캡처한다 */}
      <View
        style={styles.offscreen}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <BrandCard
          ref={cardRef}
          brandColor={BRANDING.brandColor}
          appName={BRANDING.appName}
          footerText={t('shareFooter')}
        >
          <Text style={styles.cardHeadline}>
            {t('shareHeadline', {
              years: resultYears,
              balance: money(result?.finalBalance ?? 0),
            })}
          </Text>
          <Text style={styles.cardSub}>
            {t('totalInterest')} {money(result?.totalInterest ?? 0)}
          </Text>
        </BrandCard>
      </View>
    </ScrollView>
  );
}

// props.ref로 읽으면 React Compiler가 렌더 중 ref 접근으로 보고 컴파일을 포기하므로 따로 꺼낸다
function NumberField({
  ref,
  ...props
}: {
  ref: Ref<TextInput>;
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: InputError;
  returnKeyType: 'next' | 'done';
  onSubmitEditing: () => void;
  colors: { text: string; subtext: string; border: string; background: string; faint: string };
}) {
  const labelId = useId();
  const [focused, setFocused] = useState(false);
  const errorColor = useColorScheme() === 'dark' ? ERROR_COLORS.dark : ERROR_COLORS.light;
  const errorText =
    props.error && t(props.error === 'years' ? 'errorYears' : 'errorNonNegative');
  return (
    <View style={styles.field}>
      <Text nativeID={labelId} style={[styles.label, { color: props.colors.subtext }]}>
        {props.label}
      </Text>
      <TextInput
        ref={ref}
        style={[
          styles.input,
          {
            color: props.colors.text,
            borderColor: errorText
              ? errorColor
              : focused
                ? BRANDING.brandColor
                : props.colors.faint,
            backgroundColor: props.colors.background,
          },
        ]}
        value={props.value}
        onChangeText={props.onChangeText}
        keyboardType="decimal-pad"
        inputMode="decimal"
        returnKeyType={props.returnKeyType}
        // 기본값은 제출 뒤 blur라 다음 입력란이나 오류 필드로 옮긴 포커스가 풀린다
        submitBehavior="submit"
        onSubmitEditing={props.onSubmitEditing}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        // accessibilityLabel을 주면 TalkBack이 입력값 대신 라벨만 읽는다
        accessibilityLabelledBy={labelId}
        accessibilityHint={errorText}
      />
      {errorText && (
        <Text accessibilityLiveRegion="polite" style={[styles.errorText, { color: errorColor }]}>
          {errorText}
        </Text>
      )}
    </View>
  );
}

function SummaryRow(props: {
  label: string;
  value: string;
  colors: { text: string; subtext: string };
  emphasis?: boolean;
}) {
  return (
    <View accessible style={styles.summaryRow}>
      <Text style={[styles.summaryLabel, { color: props.colors.subtext }]}>{props.label}</Text>
      <Text
        style={[
          styles.summaryValue,
          { color: props.colors.text },
          props.emphasis && styles.summaryValueEmphasis,
        ]}
      >
        {props.value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    gap: 12,
  },
  // 광고 배너는 화면 폭으로 그려지므로 최대 폭은 content가 아니라 본문에만 준다
  column: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 13,
    marginBottom: 4,
  },
  card: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
  },
  errorText: {
    fontSize: 13,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  button: {
    minHeight: 48,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 12,
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  summaryLabel: {
    fontSize: 14,
  },
  summaryValue: {
    flexGrow: 1,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  summaryValueEmphasis: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  chart: {
    borderRadius: 8,
    marginLeft: -8,
  },
  shareRow: {
    flexDirection: 'row',
    gap: 12,
  },
  secondaryButton: {
    flex: 1,
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  privacyButton: {
    alignSelf: 'center',
    minHeight: 48,
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  privacyButtonText: {
    fontSize: 13,
    textDecorationLine: 'underline',
  },
  offscreen: {
    position: 'absolute',
    left: -9999,
    top: 0,
  },
  cardHeadline: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  cardSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    marginBottom: 20,
  },
});
