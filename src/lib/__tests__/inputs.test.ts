import { parseInputs } from '../inputs';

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

  it('점 로캘에서는 쉼표를 거부한다', () => {
    expect(parseInputs({ ...VALID, principal: '10,000', annualRatePercent: '5,5' }, '.')).toEqual({
      ok: false,
      errors: { principal: 'nonNegative', annualRatePercent: 'nonNegative' },
    });
  });

  it('쉼표 로캘에서도 천 단위 구분자가 섞이면 거부한다', () => {
    expect(parseInputs({ ...VALID, principal: '1.000,5' }, ',').ok).toBe(false);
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
