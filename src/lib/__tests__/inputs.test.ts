import { DEFAULT_INPUTS, formatInputDisplay, isDefaultInputs, parseInputs } from '../inputs';

const VALID = {
  principal: '10000',
  monthlyContribution: '300',
  annualRatePercent: '5.5',
  years: '20',
};

describe('parseInputs', () => {
  it('정상 입력은 숫자로 바꿔 돌려준다', () => {
    expect(parseInputs(VALID, '.')).toEqual({
      ok: true,
      values: { principal: 10000, monthlyContribution: 300, annualRatePercent: 5.5, years: 20 },
    });
  });

  it('0과 기간 경계값(1, 100)은 허용한다', () => {
    const zeros = { principal: '0', monthlyContribution: '0', annualRatePercent: '0' };
    expect(parseInputs({ ...zeros, years: '1' }, '.').ok).toBe(true);
    expect(parseInputs({ ...zeros, years: '100' }, '.').ok).toBe(true);
  });

  it.each(['', '  ', '-1', 'abc', 'Infinity'])('금액이 잘못되면 nonNegative 오류: "%s"', (principal) => {
    expect(parseInputs({ ...VALID, principal }, '.')).toEqual({
      ok: false,
      errors: { principal: 'nonNegative' },
    });
  });

  it.each(['', '1.5', '0', '101', '-1'])('기간이 잘못되면 years 오류: "%s"', (years) => {
    expect(parseInputs({ ...VALID, years }, '.')).toEqual({ ok: false, errors: { years: 'years' } });
  });

  it('여러 필드의 오류를 모두 모은다', () => {
    expect(
      parseInputs(
        { principal: '', monthlyContribution: '-1', annualRatePercent: 'x', years: '0' },
        '.'
      )
    ).toEqual({
      ok: false,
      errors: {
        principal: 'nonNegative',
        monthlyContribution: 'nonNegative',
        annualRatePercent: 'nonNegative',
        years: 'years',
      },
    });
  });

  it('쉼표 로캘에서는 쉼표 소수를 받는다', () => {
    expect(parseInputs({ ...VALID, annualRatePercent: '5,5' }, ',')).toMatchObject({
      ok: true,
      values: { annualRatePercent: 5.5 },
    });
  });

  it.each([
    ['10,000', '.', 10000],
    ['1,234,567.5', '.', 1234567.5],
    ['10.000', ',', 10000],
    ['1.000,5', ',', 1000.5],
    ['1.234.567', ',', 1234567],
  ] as const)('세 자리씩 끊은 천 단위 구분자를 떼고 읽는다: "%s" (소수 구분자 "%s")', (principal, separator, expected) => {
    expect(parseInputs({ ...VALID, principal }, separator)).toMatchObject({
      ok: true,
      values: { principal: expected },
    });
  });

  it.each([
    ['10,5', '.'],
    ['1,0000', '.'],
    ['1000,000', '.'],
    ['1,000,00', '.'],
    ['1.00.000', ','],
  ] as const)('세 자리로 끊기지 않으면 천 단위로 보지 않고 거부한다: "%s" (소수 구분자 "%s")', (principal, separator) => {
    expect(parseInputs({ ...VALID, principal }, separator)).toEqual({
      ok: false,
      errors: { principal: 'nonNegative' },
    });
  });

  it('쉼표 로캘에서 점 소수 1.5는 그대로 1.5로 읽는다', () => {
    expect(parseInputs({ ...VALID, annualRatePercent: '1.5' }, ',')).toMatchObject({
      ok: true,
      values: { annualRatePercent: 1.5 },
    });
  });

  it('쉼표 로캘에서도 쉼표가 여러 개면 거부한다', () => {
    expect(parseInputs({ ...VALID, principal: '1,2,3' }, ',')).toEqual({
      ok: false,
      errors: { principal: 'nonNegative' },
    });
  });

  it('쉼표 로캘에서 기간 2,5는 정수가 아니라 거부한다', () => {
    expect(parseInputs({ ...VALID, years: '2,5' }, ',')).toEqual({
      ok: false,
      errors: { years: 'years' },
    });
  });

  it('쉼표 로캘에서 10,000은 소수로 보아 10으로 읽는다 (의도한 동작)', () => {
    expect(parseInputs({ ...VALID, principal: '10,000' }, ',')).toMatchObject({
      ok: true,
      values: { principal: 10 },
    });
  });
});

describe('formatInputDisplay', () => {
  it.each([
    ['10000', '.', '10,000'],
    ['300', '.', '300'],
    ['1234567.50', '.', '1,234,567.50'],
    ['1234.', '.', '1,234.'],
    ['1234,5', ',', '1.234,5'],
    ['10000', ',', '10.000'],
    ['10,000', '.', '10,000'],
    ['10.000', ',', '10.000'],
    // 쉼표 로캘에서도 점 소수를 받으므로 계산에 쓰인 값대로 보여준다
    ['1234.5', ',', '1.234,5'],
  ] as const)('"%s" (소수 구분자 "%s") -> "%s"', (raw, separator, expected) => {
    expect(formatInputDisplay(raw, separator)).toBe(expected);
  });

  it.each(['', 'abc', '-5', '10,00', '1.2.3', 'Infinity'])('읽을 수 없는 값은 그대로 둔다: "%s"', (raw) => {
    expect(formatInputDisplay(raw, '.')).toBe(raw);
  });
});

describe('isDefaultInputs', () => {
  it('네 값이 모두 기본값일 때만 true', () => {
    expect(isDefaultInputs({ ...DEFAULT_INPUTS })).toBe(true);
    expect(isDefaultInputs({ ...DEFAULT_INPUTS, years: '30' })).toBe(false);
  });
});
