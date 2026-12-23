import { PALETTES, brandTones, contrastRatio } from '@/kit/theme';
import { BRANDING, THEME_OVERRIDES } from '../branding';

describe.each(['light', 'dark'] as const)('THEME_OVERRIDES 대비 (%s)', (scheme) => {
  const colors = { ...PALETTES[scheme], ...THEME_OVERRIDES[scheme] };

  it.each([
    ['text', 'card'],
    ['text', 'background'],
    ['text', 'buttonBg'],
    ['subtext', 'card'],
    ['subtext', 'background'],
    ['faint', 'card'],
  ] as const)('%s / %s는 4.5:1 이상', (foreground, surface) => {
    expect(contrastRatio(colors[foreground], colors[surface])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['card', 'background', 'buttonBg'] as const)('accent / %s는 4.5:1 이상', (surface) => {
    const { accent } = brandTones(BRANDING.brandColor, scheme, [
      colors.card,
      colors.background,
      colors.buttonBg,
    ]);
    expect(contrastRatio(accent, colors[surface])).toBeGreaterThanOrEqual(4.5);
  });

  it('브랜드 원색 / card는 차트 선 기준 3:1 이상', () => {
    expect(contrastRatio(BRANDING.brandColor, colors.card)).toBeGreaterThanOrEqual(3);
  });
});
