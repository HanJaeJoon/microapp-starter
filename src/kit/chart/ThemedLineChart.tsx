import React from 'react';
import { Platform, ViewStyle } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { formatDecimal } from '../currency';
import { ThemeColors } from '../theme';
import { niceAxisMax } from './niceAxis';
import { yAxisDecimalPlaces } from './yAxisDecimalPlaces';

const MIN_STROKE_OPACITY = 0.9;

// 마지막 X축 라벨의 오른쪽 절반이 잘리지 않게 SVG 캔버스만 넓히는 여유 폭(px).
//
// chart-kit 은 X축 라벨을 데이터 점 위 가운데 정렬로 그리는데, 마지막 점은
// 캔버스 오른쪽 끝에서 한 칸(플롯 폭/점 개수, 점이 많으면 몇 px)밖에 안
// 떨어져 있어 "360" 같은 라벨의 오른쪽 절반이 캔버스 밖으로 나가 잘린다.
// chart-kit 은 SVG 폭을 width - margin*2 - marginRight 로 계산하면서 플롯
// 좌표는 전부 width 만 쓰므로, marginRight 를 음수로 주면 플롯/격자/범례는
// 그대로 두고 캔버스만 오른쪽으로 넓어져 라벨이 온전히 보인다.
// 12px 면 fontSize 12 기준 숫자 3~4자리 라벨의 절반을 덮는다.
const X_LABEL_RIGHT_OVERFLOW = 12;

// chart-kit 은 style.paddingRight 를 y축 라벨 자리(플롯 시작 x좌표)로 쓴다. 아래는 그 기본값이다.
const Y_LABEL_AREA = 64;

export function ThemedLineChart(props: {
  labels: string[];
  values: number[];
  /**
   * 주 계열과 함께 그릴 추가 계열. 방식별 비교처럼 여러 곡선을 겹칠 때 쓴다.
   * 색은 앱이 지정한다 - kit 은 브랜드 색 외의 팔레트를 모른다.
   */
  extraSeries?: {
    values: number[];
    /** `#RRGGBB` */
    color: string;
    /** 점선으로 그린다. 색만으로 계열을 구분하지 않게 할 때 쓴다. */
    dashed?: boolean;
  }[];
  /** 계열 이름. 주 계열부터 extraSeries 순서로 대응한다. */
  legend?: string[];
  width: number;
  height?: number;
  yAxisSuffix?: string;
  // Y축 숫자 라벨을 locale 표기법(소수/천 단위 구분자)으로 표시한다. 없으면 chart-kit 기본 표기(점, 구분자 없음)
  locale?: string;
  brandColor: string;
  colors: ThemeColors;
  // react-native-chart-kit의 style prop은 Partial<ViewStyle>만 받는다 (StyleProp 불가)
  style?: Partial<ViewStyle>;
  /** 점을 숨긴다. 회차가 많아 점이 뭉개질 때 쓴다. */
  hideDots?: boolean;
  /** 세로 격자선을 숨긴다. 점이 많아 격자가 빗살처럼 촘촘할 때 쓴다. */
  hideVerticalLines?: boolean;
  /** 곡선 보간을 끄고 직선으로 잇는다. 점이 많아 보간이 계단처럼 보일 때 쓴다. */
  straight?: boolean;
  /**
   * 곡선 아래 면 채움을 끈다.
   *
   * chart-kit 은 면을 chartConfig.color 로 칠하기 때문에 계열마다 색을 줘도
   * 면이 겹쳐 곡선 색이 묻힌다. 여러 계열을 겹칠 때는 꺼야 구분이 된다.
   */
  hideFill?: boolean;
  /**
   * y축 라벨 소수점 자릿수. 금액은 보통 0 이 읽기 좋다.
   * 생략하면 값 범위에 맞춰 고른다 (최소 1, 범위가 좁아 라벨이 뭉개질 때만 늘어난다).
   */
  decimalPlaces?: number;
  /** y축을 0부터 그린다. */
  fromZero?: boolean;
  /** y축 눈금을 0 / 50,000 / 100,000 같은 둥근 값으로 맞춘다. `fromZero`이고 값이 모두 0 이상일 때만 적용된다. */
  roundYAxis?: boolean;
}) {
  const { colors, brandColor, locale } = props;

  // chart-kit renderLegend 는 datasets[i] 색을 쓰므로 계열 수보다 긴 legend 는
  // LineChart 에 넘기기 전에 거절한다.
  assertLegendLength(props.legend, props.extraSeries?.length ?? 0);

  // chart-kit 은 선 색 콜백에 1 보다 작은 opacity 를 넘길 때가 있어
  // 여러 계열을 겹치면 색이 흐려져 구분이 어렵다. 하한을 둔다.
  const strokeOpacity = (opacity: number) => Math.max(opacity, MIN_STROKE_OPACITY);

  const datasets = [
    {
      data: props.values,
      color: (opacity = 1) => hexToRgba(brandColor, strokeOpacity(opacity)),
      strokeWidth: 2,
    },
    ...(props.extraSeries ?? []).map((series) => ({
      data: series.values,
      color: (opacity = 1) => hexToRgba(series.color, strokeOpacity(opacity)),
      strokeWidth: 2,
      strokeDashArray: series.dashed ? [6, 4] : undefined,
    })),
  ];

  // chart-kit 은 Y축 min/max 를 전 계열 합집합으로 잡으므로 자릿수도 전 계열로 고른다.
  const allValues = [...props.values, ...(props.extraSeries ?? []).flatMap((s) => s.values)];
  const decimalPlaces =
    props.decimalPlaces ??
    yAxisDecimalPlaces([...allValues, ...(props.fromZero ? [0] : [])]);
  const axis =
    props.roundYAxis && props.fromZero && allValues.every((value) => value >= 0)
      ? niceAxisMax(Math.max(...allValues), 10 ** -decimalPlaces)
      : null;

  // chart-kit 이 toFixed 로 만든 라벨을 locale 표기로 바꾼다 (de/es 는 쉼표 소수 구분자)
  const formatYLabel = (yLabel: string) =>
    locale ? formatDecimal(Number(yLabel), locale, decimalPlaces) : yLabel;
  const yMax = axis?.max ?? Math.max(...allValues);
  const longestYLabel = Number.isFinite(yMax)
    ? formatYLabel(yMax.toFixed(decimalPlaces)) + (props.yAxisSuffix ?? '')
    : '';
  const yLabelArea = yLabelAreaWidth(longestYLabel, props.width);

  return (
    <LineChart
      data={{ labels: props.labels, datasets, legend: props.legend }}
      width={props.width}
      height={props.height ?? 220}
      yAxisSuffix={props.yAxisSuffix ?? ''}
      yAxisInterval={1}
      fromZero={props.fromZero}
      // fromZero와 같이 주면 chart-kit이 축 최댓값으로 쓴다
      fromNumber={axis?.max}
      segments={axis?.segments}
      withDots={!props.hideDots}
      withVerticalLines={!props.hideVerticalLines}
      withShadow={!props.hideFill}
      formatYLabel={formatYLabel}
      chartConfig={{
        backgroundColor: colors.card,
        backgroundGradientFrom: colors.card,
        backgroundGradientTo: colors.card,
        decimalPlaces,
        color: (opacity = 1) => hexToRgba(brandColor, opacity),
        labelColor: () => colors.subtext,
        propsForDots: { r: '4', strokeWidth: '2', stroke: brandColor },
        propsForBackgroundLines: { stroke: colors.chartGrid },
        // web의 SVG 글자는 기본 글꼴이 serif라 앱 글꼴과 어긋난다
        propsForLabels: Platform.OS === 'web' ? { fontFamily: 'system-ui' } : undefined,
      }}
      bezier={!props.straight}
      // 음수 marginRight 만큼 SVG 캔버스가 넓어진다 (X_LABEL_RIGHT_OVERFLOW 주석 참고).
      // 컨테이너(카드)에는 그만큼의 오른쪽 패딩 여유가 있어야 한다.
      style={{
        ...(yLabelArea > Y_LABEL_AREA && { paddingRight: yLabelArea }),
        ...props.style,
        marginRight: -X_LABEL_RIGHT_OVERFLOW,
      }}
    />
  );
}

/** 가장 긴 y축 라벨이 잘리지 않는 라벨 자리의 폭(px). 플롯이 사라지지 않게 차트 폭의 40%까지만 넓힌다. */
export function yLabelAreaWidth(longestLabel: string, chartWidth: number): number {
  // fontSize 12 기준 글자당 약 7px, 라벨과 플롯 사이 간격(12)을 포함한 여유 16px
  return Math.max(Y_LABEL_AREA, Math.min(longestLabel.length * 7 + 16, chartWidth * 0.4));
}

/**
 * chart-kit renderLegend 가 datasets[i] 색을 쓰므로,
 * legend 가 계열 수보다 길면 런타임 예외가 난다.
 */
export function assertLegendLength(
  legend: string[] | undefined,
  extraSeriesLength: number,
): void {
  const datasetCount = 1 + extraSeriesLength;
  if (legend && legend.length > datasetCount) {
    throw new Error('ThemedLineChart: legend length exceeds dataset count');
  }
}

/**
 * `#RRGGBB` 만 받는다. `#RGB`, `rgb()`, 색 이름은 불가.
 */
export function hexToRgba(hex: string, opacity: number): string {
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    throw new Error('ThemedLineChart: color must be #RRGGBB');
  }
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}
