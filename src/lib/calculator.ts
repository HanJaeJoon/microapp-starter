import { compoundSeries, yearEndPoints, type CompoundInput, type CompoundResult } from './compound';
import { parseInputs, type InputErrors, type InputField } from './inputs';

// 화면의 상태 전이. 입력이 바뀔 때마다 다시 계산하고, 틀린 입력에서는 마지막 결과를 남긴다.

export type CalcState = {
  inputs: Record<InputField, string>;
  /** 현재 입력의 오류. 없으면 {} */
  errors: InputErrors;
  /** 마지막으로 유효했던 입력과 그 결과. 유효한 적이 없으면 null */
  valid: { values: CompoundInput; result: CompoundResult } | null;
  /** 현재 입력으로 계산하지 못해 valid가 입력과 맞지 않는다 */
  stale: boolean;
  /** 오류가 빈 필드뿐이다. 값을 지우고 새로 쓰는 중이라 틀린 입력으로 다루지 않는다 */
  incomplete: boolean;
  /** 입력은 올바르지만 결과가 유한한 수를 넘는다 */
  overflow: boolean;
};

export function initCalc(
  inputs: Record<InputField, string>,
  decimalSeparator: '.' | ','
): CalcState {
  return setInputs(
    { inputs, errors: {}, valid: null, stale: false, incomplete: false, overflow: false },
    inputs,
    decimalSeparator
  );
}

export function setField(
  state: CalcState,
  field: InputField,
  text: string,
  decimalSeparator: '.' | ','
): CalcState {
  return setInputs(state, { ...state.inputs, [field]: text }, decimalSeparator);
}

export function setInputs(
  state: CalcState,
  inputs: Record<InputField, string>,
  decimalSeparator: '.' | ','
): CalcState {
  const { valid } = state;
  const parsed = parseInputs(inputs, decimalSeparator);
  if (!parsed.ok) {
    const { errors } = parsed;
    const incomplete = (Object.keys(errors) as InputField[]).every(
      (field) => inputs[field].trim() === ''
    );
    return { inputs, errors, valid, stale: true, incomplete, overflow: false };
  }

  const { values } = parsed;
  const result = compoundSeries(values);
  // 이율이 지나치게 크면 잔액이 Infinity로 넘쳐 차트 좌표가 NaN이 된다
  if (!Number.isFinite(result.finalBalance)) {
    return { inputs, errors: {}, valid, stale: true, incomplete: false, overflow: true };
  }

  return {
    inputs,
    errors: {},
    valid: { values, result },
    stale: false,
    incomplete: false,
    overflow: false,
  };
}

/** 최종 잔액에서 넣은 원금이 차지하는 퍼센트(0-100). 잔액이 0이면 0. */
export function contributedPercent(result: CompoundResult): number {
  return result.finalBalance > 0 ? (result.totalContributed / result.finalBalance) * 100 : 0;
}

/** 차트 점. 0년 차(초기 원금만 있는 시점)부터 시작해 길이는 `years + 1`이다. */
export function yearlySeries({
  values,
  result,
}: NonNullable<CalcState['valid']>): { balance: number; contributed: number }[] {
  return [{ balance: values.principal, contributed: values.principal }, ...yearEndPoints(result)];
}

const TICK_STEPS = [1, 2, 5, 10, 20];
const MAX_TICKS = 6;

/** 차트 x축 라벨. 0부터 보기 좋은 간격의 배수만 남기고 나머지는 빈 문자열로 둔다. 길이는 `years + 1`. */
export function yearTickLabels(years: number): string[] {
  const step =
    TICK_STEPS.find((candidate) => Math.floor(years / candidate) + 1 <= MAX_TICKS) ??
    TICK_STEPS[TICK_STEPS.length - 1];
  return Array.from({ length: years + 1 }, (_, year) => (year % step === 0 ? String(year) : ''));
}
