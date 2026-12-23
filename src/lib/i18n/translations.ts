// 번역 문자열. kit/i18n 은 이 객체를 받기만 하고 내용을 모른다.
//
// 새 앱을 만들 때 키 구조는 그대로 두고 값만 갈아끼우면 된다.
// 지원 언어를 늘리려면 SUPPORTED_LOCALES 와 여기에 항목을 함께 추가한다.

export const SUPPORTED_LOCALES = ['ko', 'en', 'ja', 'de', 'es', 'zh'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];
export const FALLBACK_LOCALE: AppLocale = 'en';

type Strings = {
  title: string;
  subtitle: string;
  principalLabel: string;
  monthlyLabel: string;
  rateLabel: string;
  yearsLabel: string;
  yearsUnit: string;
  /** 스크린 리더가 읽는, 줄이지 않은 단위 */
  yearsUnitLong: string;
  yearsChip: string;
  reset: string;
  undo: string;
  heroLabel: string;
  heroStale: string;
  heroEmpty: string;
  heroOverflow: string;
  totalContributed: string;
  totalInterest: string;
  chartTitle: string;
  chartBalance: string;
  share: string;
  save: string;
  shareFooter: string;
  errorNonNegative: string;
  errorYears: string;
  savedTitle: string;
  savedBody: string;
  deniedTitle: string;
  deniedBody: string;
  shareFailTitle: string;
  shareFailBody: string;
  ok: string;
  privacyOptions: string;
};

export const translations: Record<AppLocale, Strings> = {
  ko: {
    title: '복리 계산기',
    subtitle: '매달 모으면 얼마가 되는지 바로 확인해 보세요',
    principalLabel: '초기 원금',
    monthlyLabel: '매월 적립액',
    rateLabel: '연이율',
    yearsLabel: '기간',
    yearsUnit: '년',
    yearsUnitLong: '년',
    yearsChip: '%{count}년',
    reset: '기본값으로',
    undo: '되돌리기',
    heroLabel: '%{years}년 뒤 예상 잔액',
    heroStale: '입력값을 고치면 다시 계산합니다',
    heroEmpty: '값을 입력하면 결과가 여기에 표시됩니다',
    heroOverflow: '값이 너무 커서 계산할 수 없습니다',
    totalContributed: '넣은 원금',
    totalInterest: '이자 수익',
    chartTitle: '연도별 잔액',
    chartBalance: '잔액',
    share: '공유',
    save: '이미지 저장',
    shareFooter: 'Microapp Starter로 계산',
    errorNonNegative: '0 이상으로 입력해 주세요.',
    errorYears: '1~100 사이 정수를 입력해 주세요.',
    savedTitle: '저장 완료',
    savedBody: '사진 앱에 이미지를 저장했습니다.',
    deniedTitle: '권한 필요',
    deniedBody: '이미지를 저장하려면 사진 접근 권한이 필요합니다.',
    shareFailTitle: '공유 실패',
    shareFailBody: '이미지를 만들지 못했습니다. 다시 시도해 주세요.',
    ok: '확인',
    privacyOptions: '광고 개인 설정',
  },
  en: {
    title: 'Compound Interest',
    subtitle: 'See what your monthly savings could grow to',
    principalLabel: 'Initial deposit',
    monthlyLabel: 'Monthly deposit',
    rateLabel: 'Annual rate',
    yearsLabel: 'Period',
    yearsUnit: 'yr',
    yearsUnitLong: 'years',
    yearsChip: '%{count} yr',
    reset: 'Reset',
    undo: 'Undo',
    heroLabel: 'Projected balance after %{years} yr',
    heroStale: 'Fix the inputs to recalculate',
    heroEmpty: 'Enter values to see your result here',
    heroOverflow: 'These numbers are too large to calculate',
    totalContributed: 'Total contributed',
    totalInterest: 'Interest earned',
    chartTitle: 'Balance by year',
    chartBalance: 'Balance',
    share: 'Share',
    save: 'Save image',
    shareFooter: 'Calculated with Microapp Starter',
    errorNonNegative: 'Enter a number that is 0 or more.',
    errorYears: 'Enter a whole number from 1 to 100.',
    savedTitle: 'Saved',
    savedBody: 'The image was saved to your photo library.',
    deniedTitle: 'Permission needed',
    deniedBody: 'Photo library access is required to save the image.',
    shareFailTitle: 'Share failed',
    shareFailBody: 'Could not create the image. Please try again.',
    ok: 'OK',
    privacyOptions: 'Ad privacy settings',
  },
  ja: {
    title: '複利計算',
    subtitle: '毎月の積立がいくらになるか、すぐに確認できます',
    principalLabel: '初期元本',
    monthlyLabel: '毎月の積立額',
    rateLabel: '年利',
    yearsLabel: '期間',
    yearsUnit: '年',
    yearsUnitLong: '年',
    yearsChip: '%{count}年',
    reset: '初期値に戻す',
    undo: '元に戻す',
    heroLabel: '%{years}年後の予想残高',
    heroStale: '入力値を直すと再計算します',
    heroEmpty: '値を入力すると、ここに結果が表示されます',
    heroOverflow: '値が大きすぎて計算できません',
    totalContributed: '払い込み元本',
    totalInterest: '利息',
    chartTitle: '年ごとの残高',
    chartBalance: '残高',
    share: '共有',
    save: '画像を保存',
    shareFooter: 'Microapp Starter で計算',
    errorNonNegative: '0 以上の数値を入力してください。',
    errorYears: '1 以上 100 以下の整数を入力してください。',
    savedTitle: '保存しました',
    savedBody: '写真に画像を保存しました。',
    deniedTitle: '権限が必要です',
    deniedBody: '画像を保存するには写真へのアクセス権限が必要です。',
    shareFailTitle: '共有に失敗しました',
    shareFailBody: '画像を作成できませんでした。もう一度お試しください。',
    ok: 'OK',
    privacyOptions: '広告のプライバシー設定',
  },
  de: {
    title: 'Zinseszins-Rechner',
    subtitle: 'Sieh sofort, was aus deinen Sparraten wird',
    principalLabel: 'Anfangskapital',
    monthlyLabel: 'Monatliche Sparrate',
    rateLabel: 'Jahreszins',
    yearsLabel: 'Laufzeit',
    yearsUnit: 'J.',
    yearsUnitLong: 'Jahre',
    yearsChip: '%{count} J.',
    reset: 'Zurücksetzen',
    undo: 'Rückgängig',
    heroLabel: 'Endkapital nach %{years} J.',
    heroStale: 'Eingaben korrigieren, um neu zu berechnen',
    heroEmpty: 'Werte eingeben, um das Ergebnis zu sehen',
    heroOverflow: 'Werte zu groß für die Berechnung',
    totalContributed: 'Eingezahlt',
    totalInterest: 'Zinsertrag',
    chartTitle: 'Kapitalentwicklung',
    chartBalance: 'Kapital',
    share: 'Teilen',
    save: 'Bild speichern',
    shareFooter: 'Berechnet mit Microapp Starter',
    errorNonNegative: 'Bitte eine Zahl ab 0 eingeben.',
    errorYears: 'Bitte eine ganze Zahl von 1 bis 100 eingeben.',
    savedTitle: 'Gespeichert',
    savedBody: 'Das Bild wurde in der Fotogalerie gespeichert.',
    deniedTitle: 'Berechtigung nötig',
    deniedBody: 'Zum Speichern des Bildes wird Zugriff auf die Fotogalerie benötigt.',
    shareFailTitle: 'Teilen fehlgeschlagen',
    shareFailBody: 'Das Bild konnte nicht erstellt werden. Bitte erneut versuchen.',
    ok: 'OK',
    privacyOptions: 'Datenschutz für Werbung',
  },
  es: {
    title: 'Interés compuesto',
    subtitle: 'Descubre cuánto puede crecer tu ahorro mensual',
    principalLabel: 'Capital inicial',
    monthlyLabel: 'Aporte mensual',
    rateLabel: 'Tasa anual',
    yearsLabel: 'Plazo',
    yearsUnit: 'años',
    yearsUnitLong: 'años',
    yearsChip: '%{count} a.',
    reset: 'Restablecer',
    undo: 'Deshacer',
    heroLabel: 'Saldo estimado al año %{years}',
    heroStale: 'Corrige los datos para recalcular',
    heroEmpty: 'Introduce los valores para ver el resultado',
    heroOverflow: 'Valores demasiado grandes para calcular',
    totalContributed: 'Total aportado',
    totalInterest: 'Intereses ganados',
    chartTitle: 'Saldo por año',
    chartBalance: 'Saldo',
    share: 'Compartir',
    save: 'Guardar imagen',
    shareFooter: 'Calculado con Microapp Starter',
    errorNonNegative: 'Introduce un número igual o mayor que 0.',
    errorYears: 'Introduce un número entero de 1 a 100.',
    savedTitle: 'Guardado',
    savedBody: 'La imagen se guardó en tu galería.',
    deniedTitle: 'Permiso necesario',
    deniedBody: 'Se necesita acceso a la galería para guardar la imagen.',
    shareFailTitle: 'Error al compartir',
    shareFailBody: 'No se pudo crear la imagen. Inténtalo de nuevo.',
    ok: 'OK',
    privacyOptions: 'Privacidad de anuncios',
  },
  zh: {
    title: '复利计算器',
    subtitle: '看看每月投入最终能积累多少',
    principalLabel: '初始本金',
    monthlyLabel: '每月投入',
    rateLabel: '年利率',
    yearsLabel: '年限',
    yearsUnit: '年',
    yearsUnitLong: '年',
    yearsChip: '%{count} 年',
    reset: '恢复默认',
    undo: '撤销',
    heroLabel: '%{years} 年后预计余额',
    heroStale: '修正输入后会重新计算',
    heroEmpty: '输入数值后，结果会显示在这里',
    heroOverflow: '数值过大，无法计算',
    totalContributed: '累计投入',
    totalInterest: '利息收益',
    chartTitle: '各年度余额',
    chartBalance: '余额',
    share: '分享',
    save: '保存图片',
    shareFooter: '由 Microapp Starter 计算',
    errorNonNegative: '请输入大于等于 0 的数字。',
    errorYears: '请输入 1 到 100 的整数。',
    savedTitle: '已保存',
    savedBody: '图片已保存到相册。',
    deniedTitle: '需要权限',
    deniedBody: '保存图片需要访问相册的权限。',
    shareFailTitle: '分享失败',
    shareFailBody: '未能生成图片，请重试。',
    ok: '确定',
    privacyOptions: '广告隐私设置',
  },
};
