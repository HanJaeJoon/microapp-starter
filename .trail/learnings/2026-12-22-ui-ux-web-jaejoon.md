---
title: "UI/UX 개선: 접근성, 입력 검증, web 캡처"
author: Jaejoon
date: 2026-12-22
branch: main
cost: { minutes: 1, tokens: 8073 }
id: l-ef9d63ed
scope: repo
status: active
src: agent
touches:
  - src/app/index.tsx
  - src/kit/chart/ThemedLineChart.tsx
  - src/kit/ads/AdBanner.tsx
  - app.json
---

2026-12-22 UI/UX 검토에서 코드만 봐서는 알 수 없는 것들.

web 스크린샷 캡처
- `app.json`의 `web.output`이 `static`이면 프리렌더 HTML이 라이트 스타일로 굳고 hydration이 인라인 스타일을 고치지 않아, 다크 모드 캡처가 라이트로 찍힌다(나중에 마운트되는 결과 카드만 다크). Android와 무관한 web 전용 현상이다.
- dev 서버(`expo start`)로 찍으면 LogBox 토스트와 Expo 도구 버튼이 같이 찍힌다.
- 그래서 캡처할 때만 `web.output`을 `single`로 바꿔 `expo export -p web --output-dir <저장소 밖>`으로 뽑아 정적 서빙하고, `git checkout app.json`으로 되돌린다.
- web에서 `Alert.alert`은 아무 일도 하지 않는다. Alert로 알리는 상태는 web에서 캡처할 수 없다.

`src/app/index.tsx`에서 일부러 그렇게 한 것
- 공유/저장 버튼의 `accessibilityState`에 `busy`를 넣지 않는다. RN Android(`BaseViewManager`)는 `busy: true`일 때 contentDescription을 덮어쓰고 `false`가 돼도 지우지 않아 TalkBack이 버튼 이름을 계속 busy로 읽는다.
- 입력란 이름은 `accessibilityLabel`이 아니라 라벨 Text의 `nativeID` + `accessibilityLabelledBy`로 잇는다. Android EditText에 contentDescription을 주면 TalkBack이 입력값 대신 라벨만 읽는다. 대신 iOS VoiceOver는 입력란 이름을 읽지 못한다(Android만 출시해서 그대로 뒀다).
- 소수 구분자는 `appLocale`(지역이 빠진 언어 코드)이 아니라 `getLocales()[0].decimalSeparator`로 판정한다. 언어로 판정하면 점을 쓰는 es-MX, de-CH에서 `10,000`이 10으로 계산된다.
- `AdBanner`는 `maxWidth` 컨테이너(`styles.column`) 밖에 둔다. 배너는 화면 전체 폭으로 그려지고 Android는 부모 경계 밖 터치를 받지 않는다.
- React Compiler: `try/finally` 문이 있으면 그 컴포넌트 컴파일을 건너뛰고, `props.ref`로 읽으면 "Cannot access refs during render"로 lint가 실패한다. 그래서 `runExport`는 Promise의 `finally`를 쓰고 `NumberField`는 `ref`를 구조 분해로 꺼낸다.
- 점이 24개를 넘는 차트는 `hideDots`만 주면 chart-kit bezier가 계단처럼 보인다. `straight`와 `hideVerticalLines`를 같이 준다.

결정하지 않고 남긴 것
- 브랜드 색 `#208AEF` 위 흰 글자는 대비 3.53:1이라 16px 굵은 버튼 글자가 WCAG AA(4.5:1)에 못 미친다. 브랜드 색을 바꿔야 풀리는 문제라 손대지 않았다.
- TalkBack 낭독, 키보드 다음/완료 이동, 하단 인셋, 태블릿 배너는 web 캡처로만 확인했고 Android 실기기에서는 확인하지 못했다.
