# kit

앱 도메인과 무관한 재사용 모듈. 광고 수익형 오프라인 계산기 앱의 공통 골격이다.

## 규칙

- `kit/`은 `app/`, `lib/`, `components/`를 **import하지 않는다.** 단방향 의존이며 ESLint로 강제한다
- 앱 고유 값(브랜드 색, 광고 단위 ID, 앱 이름, 번역 문자열)은 **인자나 prop으로 받는다.** kit 안에 상수로 두지 않는다
- 사용처가 1개뿐인 추상화는 kit에 올리지 않는다. 두 번째 앱에서 같은 필요가 확인되면 그때 승격한다

## 구성

- `i18n/` - 로케일 감지와 i18n 인스턴스 생성
- `currency.ts` - 통화 포맷(`formatCurrency`), 로케일 소수 표기(`formatDecimal`), 환산 대상 통화 판정
- `theme.ts` - 라이트/다크 팔레트, 브랜드 색 하나에서 글자 대비 4.5:1이 보장된 톤을 만드는
  `brandTones`/`useBrandTones`, 오류 색 `useStatusColors`, 대비 계산 `contrastRatio`
- `tokens.ts` - 간격 `space`, 모서리 `radius`, 높이/터치 타깃 `size`, 타입 스케일 `typography`, 그림자 `shadow`,
  불투명도 `opacity`, 모션 시간과 곡선 `motion`(`cubicBezier(...motion.easeOut)`). 색은 없다(색은 `theme.ts`에서 받는다)
- `ui/` - `Button`(filled/tonal/text), `Card`, 눌림 피드백 `PressableScale`
- `prefs.ts` - AsyncStorage 기반 값 저장/복원
- `ads/` - AdMob 배너, UMP 광고 동의, 보상형 광고 (아래 참고)
- `share/` - 브랜드 카드 골격과 캡처/공유/저장
- `chart/` - 차트 라벨 처리와 테마 적용 라인 차트 (아래 참고)

## chart/ - Y축 라벨 로케일 표기

`ThemedLineChart` 에 `locale` 을 넘기면 Y축 라벨을 `formatDecimal` 로 그 로케일 표기로
그린다 (de/es 는 `1.234,5`, en/ko 는 `1,234.5`). kit 은 앱 로케일을 모르므로 prop 으로 받고,
생략하면 chart-kit 기본 표기(점, 천 단위 구분자 없음)다. `decimalPlaces` 를 생략하면
`chart/yAxisDecimalPlaces.ts` 가 전 계열 값 범위로 자릿수를 고른다 (최소 1, 범위가 좁아
라벨이 `0.0` 으로 뭉개지거나 반올림 때문에 라벨 간격이 고르지 않으면 늘린다, 최대 4).
금액처럼 자릿수가 정해진 값은 `decimalPlaces` 를 준다.

```tsx
<ThemedLineChart labels={labels} values={values} decimalPlaces={0} locale={appLocale} ... />
```

`fromZero`는 Y축을 0부터 그린다. `roundYAxis`를 같이 주면 눈금이 둥근 값(0 / 50,000 / 100,000)이 된다(값이 모두 0 이상일 때만, `chart/niceAxis.ts`).
`extraSeries` 항목에 `dashed: true`를 주면 그 계열만 점선이라 색을 구분하기 어려워도 계열을 알아볼 수 있다.

### 다른 앱에 역전파할 때 (loan-calculator, brick-rogue, poker-defense 의 kit/chart)

1. `chart/yAxisDecimalPlaces.ts`, `chart/niceAxis.ts`와 테스트 `__tests__/yAxisDecimalPlaces.test.ts`, `__tests__/niceAxis.test.ts`를 복사하고,
   `currency.ts` 에 `formatDecimal` 이 없으면 함수와 `currency.test.ts` 의 해당 describe 를 가져온다
2. `ThemedLineChart.tsx`에 `locale`/`roundYAxis` prop, `formatYLabel`, `decimalPlaces` 기본값, 축(`niceAxisMax`)과
   라벨 자리(`yLabelAreaWidth`) 계산을 이 파일과 같게 넣는다. 그 앱 고유 기능(extraSeries 등)은 그대로 둔다
3. 차트를 쓰는 화면에서 `locale={appLocale}` 을 넘긴다. 천 단위 구분자가 붙어 라벨이 넓어지므로
   큰 금액 차트는 de/es 로 바꿔 Y축이 잘리지 않는지 눈으로 본다

## 디자인 토큰/공용 UI를 다른 앱에 역전파할 때

1. `tokens.ts`, `ui/`, `theme.ts`와 테스트 `__tests__/brandTones.test.ts`를 복사한다. `theme.ts`의
   기존 export는 그대로이고 추가만 있다. `ui/`는 `react-native-reanimated` 4 이상이 필요하다
2. 화면에서 `const tones = useBrandTones(BRANDING.brandColor)`를 만들어 `Button`의 `tones`로 넘기고,
   `Card`에는 `useThemeColors()` 결과를 `colors`로 넘긴다. 브랜드 색은 `#RRGGBB`여야 한다
3. `accent`는 kit 기본 `PALETTES` 표면에 맞춘 값이다. 표면 색을 override하는 앱은
   `useBrandTones(brandColor, [colors.card, colors.background, colors.buttonBg])`처럼 `surfaces`를 넘긴다

## ads/ - UMP 광고 동의

EEA/UK 등 규제 지역에 배포하려면 광고를 요청하기 전에 UMP(Google User Messaging
Platform) 동의를 받아야 한다. 동의 흐름 없이 배포하면 정책 위반 소지가 있다.

- `ads/consentLogic.ts` - 결과 해석/재시도(`backoffMs`)/디버그 옵션 정리. 네이티브를 모르는 순수 함수
- `ads/consent.ts` - `AdsConsent` 호출 어댑터와 결과 스토어 (`consent.web.ts` 는 웹 스텁)
- `ads/AdBanner.tsx` - `enabled` 프롭으로 동의 판정 전 배너 요청을 막는다
- `ads/rewardedState.ts` / `ads/rewarded.ts` - 보상형 광고 (아래 별도 절)

### 공개 API

| 함수 | 용도 |
| --- | --- |
| `ensureAdsConsent(options?)` | 앱 시작 시 1회. 동의 정보 갱신 -> 필요하면 폼 표시 -> `ConsentResult` |
| `shouldRequestAds(result, whenUnavailable?)` | 배너를 띄워도 되는지. 판정 전이면 `false` |
| `showPrivacyOptions()` | 설정 화면의 "광고 개인 설정" 진입점 |
| `usePrivacyOptionsRequired()` | 그 버튼을 노출해야 하는지 |
| `useAdsConsentResult()` | 마지막 판정 구독 (판정 전 `null`) |

`ConsentResult.outcome` 은 `obtained` / `not-required` / `required` / `unavailable`
네 가지다. 네이티브 모듈이 없는 환경(Expo Go/웹)과 UMP 호출 실패는 예외를 던지지 않고
`unavailable` 로 돌아오며, `canRequestAds` 를 임의로 `true` 로 만들지 않는다.
그 경우 광고를 요청할지는 앱이 정한다:

```ts
shouldRequestAds(consent);          // 기본 'allow' - 판단 불가면 광고를 띄운다
shouldRequestAds(consent, 'block'); // 규제 지역 비중이 크면 아예 막는다
```

디버그 옵션(`debugGeography: 'EEA'`, `testDeviceIdentifiers`)은 `__DEV__` 에서만
적용되고 릴리스 빌드에서는 kit 이 버린다.

문구는 kit 에 없다. "광고 개인 설정" 버튼 라벨은 앱 i18n 에 둔다.

### 다른 앱에 역전파할 때 (3줄)

1. `src/kit/ads/consent.ts`, `consent.web.ts`, `consentLogic.ts` 와 테스트
   `src/kit/__tests__/consentLogic.test.ts` 를 복사하고, `AdBanner` 에 `enabled` 프롭을 추가한다
2. 앱 진입점(`src/app/_layout.tsx`)의 마운트 이펙트에서 `ensureAdsConsent()` 를 호출하고,
   배너에 `enabled={shouldRequestAds(useAdsConsentResult())}` 를 넘긴다
3. 설정/정보 화면에 `usePrivacyOptionsRequired()` 가 `true` 일 때만 보이는 버튼을 두고
   `showPrivacyOptions()` 를 연결한다. 라벨은 그 앱의 지원 로케일 전부에 추가한다

의존성 추가는 없다 (`react-native-google-mobile-ads` 를 이미 쓰고 있다).
Android 대상이므로 `app.json` 의 iOS 전용 UMP 설정은 건드리지 않는다.

## ads/ - 보상형 광고

"광고를 보고 이어하기/하트 충전" 류의 보상형 광고. 광고 SDK 는 콜백으로만 말을 걸어오고
(로드 완료/실패/보상/닫힘) 순서가 기기마다 달라서, 그 순서를 화면 코드에 흩어 두면
"보상을 두 번 주는" 류의 버그가 생긴다. 전이를 상태 기계 한곳에 모으고 화면은 상태만 본다.

- `ads/rewardedState.ts` - 전이/재시도 정책. 네이티브를 모르는 순수 함수 (백오프는 `consentLogic.ts` 의 `backoffMs` 를 같이 쓴다)
- `ads/rewarded.ts` - `RewardedAd` 호출 어댑터와 `useRewardedAd` 훅 (`rewarded.web.ts` 는 웹 스텁)

### 공개 API

| 이름 | 용도 |
| --- | --- |
| `useRewardedAd(options)` | 광고 한 개를 로드해 두고 필요할 때 보여준다 |
| `rewardedReducer(state, event, policy?)` | 상태 기계 (정책 생략 시 `DEFAULT_RETRY_POLICY`) |
| `initialRewardedState(enabled)` | 마운트 시점 상태 (`true` 면 `loading`, `false` 면 `blocked`) |
| `loadEffect(status, failures, policy?)` | 상태가 바뀐 뒤 할 로드 동작 (재시도 지연 포함) |

화면 판단(보여줄 수 있는지, 모의 게이트, 광고 불가, 동의 대기)은 훅 반환값
`ready` / `useMockGate` / `unavailable` / `blocked` 로 받는다.

```ts
const rewarded = useRewardedAd({
  productionUnitId: BRANDING.adRewardedUnitId ?? undefined,
  onReward: grantContinue,
  enabled: shouldRequestAds(useAdsConsentResult()), // UMP 동의 게이트
  retry: { baseDelayMs: 30_000 }, // 생략 가능. 지정한 항목만 기본값을 덮어쓴다
});
```

`RewardedStatus` 는 일곱 가지다.

| 상태 | 뜻 | 화면 |
| --- | --- | --- |
| `blocked` | `enabled=false`. 로드도 리스너 등록도 하지 않는다 | 버튼 비활성 |
| `unavailable` | 네이티브 모듈이 없다 (Expo Go) | 모의 게이트로 폴백 |
| `loading` | 로드 중 | 버튼 비활성 |
| `ready` | 보여줄 수 있다 | 버튼 활성 |
| `showing` | 표시 중 | - |
| `error` | 로드 실패, 재시도 대기 | 버튼 비활성 |
| `exhausted` | 재시도 상한까지 실패, 또는 웹 | "광고를 사용할 수 없습니다" |

- **동의 게이트는 훅 안에 있다.** `enabled` 가 `false` 인 동안에는 광고 객체를 만들지 않고
  상태는 `blocked` 다. `false -> true` 로 바뀌면 그때 로드가 시작되고, `true -> false` 면
  광고 객체를 정리하고 다시 `blocked` 로 돌아간다. 훅을 조건부로 부르려고 호스트
  컴포넌트를 따로 둘 필요가 없다
- **재시도는 상한이 있다.** 기본은 재시도 3회, 지연 2초 -> 4초 -> 8초(상한 30초)이고
  모두 실패하면 `exhausted` 에서 멈춘다. 무한 재시도는 재고가 없는 계정에서 버튼이
  영영 비활성인 채로 남는다. 옵션 `retry: { maxRetries, baseDelayMs, maxDelayMs }`
  로 조절한다 (`retry: { baseDelayMs: 30_000 }` 이면 30초 간격 3회)
- `exhausted` 에서 사용자가 다시 시도할 수 있게 하려면 `reload()` 를 버튼에 건다
- 로드 실패를 곧바로 무료 보상으로 바꾸지 않는다. 광고를 안 보고도 보상을 얻는 길이 된다.
  모의 게이트 폴백은 네이티브 모듈이 아예 없을 때(`unavailable`, Expo Go)만이다
- 웹 스텁(`rewarded.web.ts`)은 항상 `exhausted` 를 돌려준다. 웹에서는 광고도 무료 보상도 없고
  `reload()` 는 아무 일도 하지 않는다

문구는 kit 에 없다. "광고를 사용할 수 없습니다", "광고 불러오는 중" 같은 라벨과 `Alert` 는
앱 i18n 에 둔다.

### 다른 앱에 역전파할 때 (3줄)

1. `src/kit/ads/rewardedState.ts`, `rewarded.ts`, `rewarded.web.ts` 와 테스트
   `src/kit/__tests__/rewardedState.test.ts` 를 복사하고, 앱의 `src/lib/ads/` 사본
   (`rewarded.ts`, `rewardedState.ts`, `__tests__/rewardedState.test.ts`)을 지운다
2. 동의 게이트용 호스트 컴포넌트(brick-rogue `components/RewardedRetryHost.tsx`,
   poker-defense `app/index.tsx` 안 `RewardedAdHost`)와 그 상태를 올려받던
   `useState` / `onChange` 배선을 지우고, 화면에서 훅을 직접 부른다:
   `const rewarded = useRewardedAd({ productionUnitId, onReward, enabled: adsAllowed })`
3. 광고 불가 안내를 붙인다. `rewarded.unavailable` 이면 "광고를 사용할 수 없습니다" 를
   버튼 자리에 띄우고, 기존의 "로드 중" 라벨은 `!rewarded.useMockGate && !rewarded.ready`
   조건을 그대로 쓴다

상태 전이를 보고 동작하는 코드(poker-defense 의 `gateAction(prev, next)`)가 있으면
`blocked` 가 새로 들어온다는 것에 주의한다. 동의 전 초기 상태가 `loading` 이 아니라
`blocked` 이고, 여기서는 어떤 보상도 나오지 않는다.

의존성 추가는 없다 (`react-native-google-mobile-ads` 를 이미 쓰고 있다).

### 이번 정리에서 바뀐 API (이미 kit 을 복사한 앱)

`src/kit/` 를 통째로 다시 복사한 뒤 앱 코드에서 다음을 고친다.

- `INITIAL_REWARDED_STATE` -> `initialRewardedState(true)`.
  `createRewardedReducer(policy)` -> `rewardedReducer(s, e, policy)`.
  `events.reduce(rewardedReducer, s)` 는 index 가 정책 자리로 들어가므로
  `events.reduce((acc, e) => rewardedReducer(acc, e), s)` 로 바꾼다
- `useRewardedAd` 의 `maxRetries` / `retryBaseDelayMs` / `retryMaxDelayMs` ->
  `retry: { maxRetries, baseDelayMs, maxDelayMs }`
- `canShow` / `shouldUseMockGate` / `isUnavailable` / `isBlocked` 와 `rewardedState` 의
  `retryDelayMs`, `resolveRetryPolicy`, `isExhausted` 는 없어졌다. 훅 반환값
  `ready` / `useMockGate` / `unavailable` / `blocked` 나 `state.status` 비교로 바꾼다
- `getAdsConsentResult()` 와 `ensureAdsConsent` 의 `maxRetries` 옵션은 없어졌다.
  판정은 `useAdsConsentResult()` 로 받는다
- `currency.ts` 의 `formatKrwApprox` / `formatApproxConverted` 는 없어졌다
  (`formatDecimal` 은 차트 Y축 로케일 표기용으로 다시 들어왔다)
