import type { TextStyle } from 'react-native';

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, full: 9999 } as const;

/** 입력 상자/채운 버튼 높이와 최소 터치 타깃(dp). */
export const size = { control: 52, touch: 48 } as const;

export const typography = {
  display: { fontSize: 36, lineHeight: 44, fontWeight: '700', letterSpacing: -0.5 },
  headline: { fontSize: 28, lineHeight: 36, fontWeight: '700', letterSpacing: -0.4 },
  title: { fontSize: 18, lineHeight: 24, fontWeight: '600', letterSpacing: 0 },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400', letterSpacing: 0 },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontWeight: '600', letterSpacing: 0 },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0 },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: 0 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400', letterSpacing: 0 },
} as const satisfies Record<string, TextStyle>;

export const tabularNums = { fontVariant: ['tabular-nums'] } as const satisfies TextStyle;

// boxShadow 문자열. 라이트에서만 쓴다(다크에서는 그림자가 보이지 않아 테두리로 구획한다).
export const shadow = {
  card: '0 1px 2px rgba(16, 24, 40, 0.06), 0 1px 3px rgba(16, 24, 40, 0.04)',
  raised: '0 8px 20px rgba(16, 24, 40, 0.14)',
} as const;

/** `dimmed`는 현재 입력과 맞지 않는 결과를 흐릴 때 쓴다. */
export const opacity = { disabled: 0.4, dimmed: 0.7 } as const;

/** 시간은 ms. `easeOut`은 `cubicBezier(...motion.easeOut)`로 쓴다. */
export const motion = { fast: 120, base: 200, slow: 320, easeOut: [0.23, 1, 0.32, 1] } as const;
