import type { CompoundInput } from './compound';

export type InputField = 'principal' | 'monthlyContribution' | 'annualRatePercent' | 'years';
export type InputError = 'nonNegative' | 'years';
export type InputErrors = Partial<Record<InputField, InputError>>;

export const DEFAULT_INPUTS: Record<InputField, string> = {
  principal: '10000',
  monthlyContribution: '300',
  annualRatePercent: '5',
  years: '20',
};

export function isDefaultInputs(raw: Record<InputField, string>): boolean {
  return (Object.keys(DEFAULT_INPUTS) as InputField[]).every(
    (field) => raw[field] === DEFAULT_INPUTS[field]
  );
}

// 화면이 천 단위 구분자를 넣어 보여주므로 그대로 다시 쳐도 같은 값으로 읽혀야 한다.
// 세 자리씩 맞게 끊긴 꼴에서만 떼야 `1.5`(쉼표 로캘)나 `10,5`(점 로캘)를 엉뚱한 수로 읽지 않는다.
const GROUPED = { '.': /^\d{1,3}(,\d{3})+(\.\d*)?$/, ',': /^\d{1,3}(\.\d{3})+(,\d*)?$/ };

/** 천 단위 구분자를 떼고 소수 구분자를 점으로 바꾼다. */
function normalize(text: string, decimalSeparator: '.' | ','): string {
  const trimmed = text.trim();
  const ungrouped = GROUPED[decimalSeparator].test(trimmed)
    ? trimmed.replaceAll(decimalSeparator === ',' ? '.' : ',', '')
    : trimmed;
  return decimalSeparator === ',' ? ungrouped.replace(',', '.') : ungrouped;
}

function toNumber(text: string, decimalSeparator: '.' | ','): number {
  const normalized = normalize(text, decimalSeparator);
  // 빈 문자열은 Number('') === 0 이 되므로 따로 걸러낸다
  return normalized === '' ? NaN : Number(normalized);
}

/** 포커스가 없는 금액 입력란에 보일 문자열. 읽을 수 없는 값은 고칠 수 있게 그대로 둔다. */
export function formatInputDisplay(raw: string, decimalSeparator: '.' | ','): string {
  const digits = /^(\d+)(?:\.(\d*))?$/.exec(normalize(raw, decimalSeparator));
  if (!digits || !Number.isFinite(toNumber(raw, decimalSeparator))) return raw;
  const [, integer, fraction] = digits;
  // 앱 로캘에는 지역이 없어 es-MX에서 소수점과 천 단위 구분자가 겹치므로 소수 구분자의 반대쪽을 쓴다
  const grouped = integer.replace(/\B(?=(\d{3})+$)/g, decimalSeparator === ',' ? '.' : ',');
  return fraction === undefined ? grouped : `${grouped}${decimalSeparator}${fraction}`;
}

// 빈 문자열이나 잘못된 숫자는 필드별 오류로 돌려 화면이 안내를 띄우게 한다.
// 도메인 함수는 RangeError 를 던지므로 여기서 미리 걸러 예외로 흐름을 만들지 않는다.
export function parseInputs(
  raw: Record<InputField, string>,
  decimalSeparator: '.' | ','
): { ok: true; values: CompoundInput } | { ok: false; errors: InputErrors } {
  const values = {
    principal: toNumber(raw.principal, decimalSeparator),
    monthlyContribution: toNumber(raw.monthlyContribution, decimalSeparator),
    annualRatePercent: toNumber(raw.annualRatePercent, decimalSeparator),
    years: toNumber(raw.years, decimalSeparator),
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
