import { StyleSheet, View } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';

import type { BrandTones, ThemeColors } from '@/kit/theme';
import { motion, radius, size, space, typography } from '@/kit/tokens';
import { PressableScale } from '@/kit/ui/PressableScale';

import { t } from '@/lib/i18n';

const YEAR_OPTIONS = ['5', '10', '20', '30', '40'];

const EASE_OUT = cubicBezier(...motion.easeOut);

export function YearChips({
  value,
  onSelect,
  colors,
  tones,
}: {
  value: string;
  onSelect: (years: string) => void;
  colors: ThemeColors;
  tones: BrandTones;
}) {
  return (
    <View style={styles.row}>
      {YEAR_OPTIONS.map((years) => {
        const selected = value.trim() === years;
        return (
          <PressableScale
            key={years}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${t('yearsLabel')} ${years} ${t('yearsUnitLong')}`}
            onPress={() => onSelect(years)}
            style={styles.target}
          >
            <Animated.View
              style={[
                styles.pill,
                {
                  backgroundColor: selected ? tones.primary : colors.card,
                  borderColor: selected ? tones.primary : colors.border,
                  transitionProperty: ['backgroundColor', 'borderColor'],
                  transitionDuration: motion.base,
                  transitionTimingFunction: EASE_OUT,
                },
              ]}
            >
              <Animated.Text
                style={[
                  typography.label,
                  {
                    color: selected ? tones.onPrimary : colors.text,
                    fontWeight: selected ? '600' : '500',
                    transitionProperty: 'color',
                    transitionDuration: motion.base,
                    transitionTimingFunction: EASE_OUT,
                  },
                ]}
              >
                {t('yearsChip', { count: years })}
              </Animated.Text>
            </Animated.View>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: space.sm,
  },
  target: {
    flex: 1,
    minHeight: size.touch,
    justifyContent: 'center',
  },
  pill: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.full,
  },
});
