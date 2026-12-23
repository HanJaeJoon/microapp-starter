---
title: "UI/UX 2차 재설계: 즉시 계산, 브랜드 톤, 차트 (12/22 learning에 추가)"
author: Jaejoon
date: 2026-12-23
branch: main
cost: { minutes: 1, tokens: 3250 }
id: l-6f268f96
scope: repo
status: active
src: agent
touches:
  - src/app/index.tsx
  - src/lib/inputs.ts
  - src/kit/theme.ts
  - src/kit/chart/ThemedLineChart.tsx
---

2026-12-23 UI/UX 2차 재설계에서 코드만 봐서는 알 수 없는 것들.

결정과 이유
- `src/app/index.tsx`에서 "계산하기" 버튼을 없애고 입력이 바뀔 때마다 계산한다(`src/lib/calculator.ts`의 `setInputs`). 버튼 방식은 입력을 고친 뒤 다시 누르기 전까지 화면의 결과가 입력과 맞지 않았다. 버튼을 되살리지 않는다.
- 히어로와 채운 버튼 배경은 브랜드 원색 `#208AEF`이 아니라 `brandTones().primary`(`#1B75CB`)다. 원색 위 흰 글자는 3.53:1이라 작은 글자가 4.5:1에 못 미친다. 원색은 차트 선과 포커스 테두리 같은 비텍스트 그래픽에만 쓴다(3:1이면 된다). 히어로 글자에 알파(0.85 등)를 주면 다시 4.5:1 아래로 떨어진다.
- 오류가 빈 필드뿐이면 `CalcState.incomplete`로 보고 히어로 문구와 불투명도를 그대로 둔다. 값을 지우고 새로 쓰는 흔한 동작마다 가장 큰 요소가 깜빡이던 것을 막는 규칙이다.
- 흐림은 `opacity.dimmed` 0.7이다. 0.45는 큰 글자 기준 3:1에도 못 미쳤다.
- `NumberField`의 오류 문구는 항상 마운트된 래퍼 View가 live region이고 안의 Text만 조건부다. Android는 새로 붙은 live region 노드를 낭독하지 않는다(RN 0.86 소스로 판단, 실기기 미확인).
- 금액 입력란은 포커스가 없을 때만 천 단위 구분자를 보인다(`formatInputDisplay`). 편집 중에 표기를 바꾸면 커서가 튄다. 그래서 `parseInputs`는 세 자리씩 맞게 끊긴 구분자(`10,000`, de `10.000`)도 받는다. `1.5`(쉼표 로캘), `10,5`(점 로캘)는 기존대로 읽는다.
- 입력 저장은 `stale`이 아닐 때만 한다. 지우다 만 값이 저장되면 다음 실행 첫 화면이 오류로 시작한다.

시도했다가 버린 것
- 차트 `bezier` + 점 숨김: 점이 20개여도 선이 물결친다. 항상 `straight`로 그린다.
- y축을 데이터 최솟값에서 시작: 면 채움 비율이 히어로의 원금/이자 비율과 어긋난다. `fromZero`와 0년 차 점을 쓴다.
- 선택된 칩을 `tones.container`로 칠하기: 기본 칩 배경(`buttonBg`)과 대비가 1.0:1이라 구분되지 않는다. `tones.primary`로 채운다.
- 히어로 비율 막대를 트랙 + 채움으로 그리기: 진행률 표시줄처럼 읽힌다. 틈이 있는 두 조각으로 그린다.

web 캡처 (12/22 learning에 더해)
- Playwright `fill()`은 포커스될 때 표기가 바뀌는 입력란(`10,000` -> `10000`)에서 값을 바꾸지 못한다. 선택이 풀리기 때문이다. 클릭, Ctrl+A, Backspace, 타이핑으로 넣는다. 실제 키 입력은 문제없다.
- Chrome 기본 포커스 링은 `outline-style: auto`라 `outlineWidth: 0`으로는 안 꺼진다. web에서만 `outlineStyle: 'none'`을 준다(RN 0.86 타입은 `'none'`을 받지 않는다).
- chart-kit 축 라벨은 web에서 SVG 기본 글꼴(serif)로 그려진다. `ThemedLineChart`가 web에서만 `propsForLabels.fontFamily`를 준다. Android와 무관하다.

확인하지 못한 것
- TalkBack 낭독 전부(히어로 live region의 1초 디바운스, 오류 문구, 칩), 200% 글자 크기, Hermes의 `Intl.NumberFormat.formatToParts`(실패하면 통화 코드로 대체), 포커스할 때 커서 위치, `boxShadow` 모양, Reanimated CSS transition 체감은 Android 실기기에서 보지 못했다.
