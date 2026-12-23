import {
  contributedPercent,
  initCalc,
  setField,
  setInputs,
  yearTickLabels,
  yearlySeries,
} from '../calculator';
import { DEFAULT_INPUTS } from '../inputs';

describe('calculator', () => {
  const initial = initCalc(DEFAULT_INPUTS, '.');

  it('유효한 입력이면 처음부터 결과가 있다', () => {
    expect(initial).toMatchObject({ errors: {}, stale: false, incomplete: false, overflow: false });
    expect(initial.valid?.values.years).toBe(20);
    expect(initial.valid?.result.totalContributed).toBe(82000);
  });

  it('입력이 바뀌면 바로 다시 계산한다', () => {
    const next = setField(initial, 'years', '10', '.');
    expect(next.stale).toBe(false);
    expect(next.valid?.values.years).toBe(10);
    expect(next.valid?.result.totalContributed).toBe(46000);
  });

  it('틀린 입력이면 오류와 stale을 세우고 이전 결과를 남긴다', () => {
    const next = setField(initial, 'years', '0', '.');
    expect(next).toMatchObject({ errors: { years: 'years' }, stale: true, incomplete: false });
    expect(next.inputs.years).toBe('0');
    expect(next.valid).toBe(initial.valid);
  });

  it.each(['', '  '])('오류 난 필드가 비어 있을 뿐이면 incomplete: "%s"', (text) => {
    const next = setField(initial, 'principal', text, '.');
    expect(next).toMatchObject({ errors: { principal: 'nonNegative' }, stale: true, incomplete: true });
    expect(next.valid).toBe(initial.valid);
  });

  it('빈 필드와 틀린 필드가 섞이면 incomplete가 아니다', () => {
    const next = setField(setField(initial, 'principal', '', '.'), 'years', '0', '.');
    expect(next).toMatchObject({ stale: true, incomplete: false });
  });

  it('고치면 오류와 stale이 풀린다', () => {
    const fixed = setField(setField(initial, 'years', '', '.'), 'years', '5', '.');
    expect(fixed).toMatchObject({ errors: {}, stale: false, incomplete: false });
    expect(fixed.valid?.values.years).toBe(5);
  });

  it('처음부터 틀리면 결과가 없고, 기본값으로 되돌리면 생긴다', () => {
    const broken = initCalc({ ...DEFAULT_INPUTS, principal: 'abc' }, '.');
    expect(broken).toMatchObject({ valid: null, stale: true });
    expect(setInputs(broken, DEFAULT_INPUTS, '.')).toEqual(initial);
  });

  it('쉼표 로캘의 소수를 읽는다', () => {
    expect(setField(initial, 'annualRatePercent', '5,5', ',').stale).toBe(false);
    expect(setField(initial, 'annualRatePercent', '5,5', '.').stale).toBe(true);
  });

  it('결과가 Infinity로 넘치면 overflow를 세우고 이전 결과를 남기며, 고치면 풀린다', () => {
    const state = initCalc({ ...DEFAULT_INPUTS, years: '100' }, '.');
    const next = setField(state, 'annualRatePercent', '99999', '.');
    expect(next).toMatchObject({ errors: {}, stale: true, incomplete: false, overflow: true });
    expect(next.valid).toBe(state.valid);
    expect(setField(next, 'annualRatePercent', '5', '.')).toEqual(state);
  });
});

describe('contributedPercent', () => {
  it('원금 비율을 퍼센트로 돌려주고 잔액 0이면 0', () => {
    const noInterest = initCalc({ ...DEFAULT_INPUTS, annualRatePercent: '0' }, '.').valid!;
    expect(contributedPercent(noInterest.result)).toBe(100);
    const empty = initCalc({ ...DEFAULT_INPUTS, principal: '0', monthlyContribution: '0' }, '.').valid!;
    expect(contributedPercent(empty.result)).toBe(0);
  });
});

describe('yearlySeries', () => {
  it('0년 차는 초기 원금이고 마지막은 최종 결과다', () => {
    const valid = initCalc({ ...DEFAULT_INPUTS, years: '3' }, '.').valid!;
    const series = yearlySeries(valid);
    expect(series).toHaveLength(4);
    expect(series[0]).toEqual({ balance: 10000, contributed: 10000 });
    expect(series[3]).toMatchObject({
      balance: valid.result.finalBalance,
      contributed: valid.result.totalContributed,
    });
  });
});

describe('yearTickLabels', () => {
  it.each([
    [1, ['0', '1']],
    [5, ['0', '1', '2', '3', '4', '5']],
    [7, ['0', '2', '4', '6']],
    [20, ['0', '5', '10', '15', '20']],
    [40, ['0', '10', '20', '30', '40']],
    [100, ['0', '20', '40', '60', '80', '100']],
  ])('%i년', (years, expected) => {
    const labels = yearTickLabels(years);
    expect(labels).toHaveLength(years + 1);
    expect(labels.filter(Boolean)).toEqual(expected);
    // 라벨은 자기 연도 자리에 있어야 한다
    expect(labels.every((label, year) => label === '' || label === String(year))).toBe(true);
  });
});
