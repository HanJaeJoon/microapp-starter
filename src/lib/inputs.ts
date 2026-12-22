import type { CompoundInput } from './compound';

export type InputField = 'principal' | 'monthlyContribution' | 'annualRatePercent' | 'years';
export type InputError = 'nonNegative' | 'years';
export type InputErrors = Partial<Record<InputField, InputError>>;

// 빈 문자열이나 잘못된 숫자는 필드별 오류로 돌려 화면이 안내를 띄우게 한다.
// 도메인 함수는 RangeError 를 던지므로 여기서 미리 걸러 예외로 흐름을 만들지 않는다.
export function parseInputs(
  raw: Record<InputField, string>,
  decimalSeparator: '.' | ','
): { ok: true; values: CompoundInput } | { ok: false; errors: InputErrors } {
  const toNumber = (text: string) => {
    // 빈 문자열은 Number('') === 0 이 되므로 따로 걸러낸다
    if (text.trim() === '') return NaN;
    // 점을 쓰는 로캘에서 쉼표를 바꾸면 `10,000`이 10으로 읽히므로 쉼표 로캘에서만 바꾼다
    return Number(decimalSeparator === ',' ? text.replace(',', '.') : text);
  };

  const values = {
    principal: toNumber(raw.principal),
    monthlyContribution: toNumber(raw.monthlyContribution),
    annualRatePercent: toNumber(raw.annualRatePercent),
    years: toNumber(raw.years),
  };

  const errors: InputErrors = {};
  for (const field of ['principal', 'monthlyContribution', 'annualRatePercent'] as const) {
    if (!Number.isFinite(values[field]) || values[field] < 0) errors[field] = 'nonNegative';
  }
  if (!Number.isInteger(values.years) || values.years < 1 || values.years > 100) {
    errors.years = 'years';
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, values };
}
