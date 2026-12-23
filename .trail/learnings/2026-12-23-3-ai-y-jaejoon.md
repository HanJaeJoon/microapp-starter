---
title: "3차 AI 티 정리: 입력 카드 해체, 둥근 y축, 공유 카드 꼬리말"
author: Jaejoon
date: 2026-12-23
branch: main
cost: { minutes: 1, tokens: 3164 }
id: l-8a743d29
scope: repo
status: active
src: agent
touches:
  - src/app/index.tsx
  - src/components/NumberField.tsx
  - src/components/YearChips.tsx
  - src/kit/chart/ThemedLineChart.tsx
---

2026-12-23 UI/UX 3차(생성형 도구가 관성으로 얹은 요소 걷어내기)에서 코드만 봐서는 알 수 없는 것들.

결정과 이유
- `src/app/index.tsx`의 입력란과 기간 칩은 `Card` 없이 화면 배경 위에 바로 둔다. 입력란이 이미 테두리 상자라 카드로 감싸면 상자 안 상자가 됐다. 구획은 간격으로 나눈다(구획 사이 `space.xl`, 구획 안 `space.md`~`space.lg`). 다시 카드로 감싸지 않는다.
- 그래서 `NumberField`의 상자 배경은 `colors.card`, `YearChips`의 선택 안 된 칩은 `colors.card` + 1px `colors.border`다. 이전 칩 색 `colors.buttonBg`는 화면 배경과 대비가 1.05:1이라 배경 위에서는 보이지 않는다.
- 히어로에는 그림자를 쓰지 않는다(`shadow.raised` 토큰은 kit export라 남겨 뒀다).
- `NumberField`의 포커스 표시는 옅은 후광이 아니라 테두리와 같은 색의 `0 0 0 1.5px` 그림자다. 후광 색 `tones.container`는 화면 배경 위에서 1.06:1이라 보이지 않았다. 오류 중에 포커스되면 그림자도 오류 색이다.
- 공유 카드 꼬리말(`shareFooter`)은 앱 이름이 아니라 계산 조건(초기 금액, 매월 금액, 연이율)이다. 앱 이름은 `BrandCard`가 위에 이미 찍는다.
- `shareFailTitle`은 "내보내지 못했습니다"처럼 원인을 단정하지 않는 말이다. 같은 catch가 캡처, 공유 시트, 갤러리 저장 실패를 모두 받는다.
- `ThemedLineChart`의 `roundYAxis`는 chart-kit의 `fromZero` + `fromNumber`(축 최댓값) + `segments`로 구현했다(`src/kit/chart/niceAxis.ts`). chart-kit은 구간이 1개면 눈금 대신 첫 데이터 값만 찍으므로 최소 2구간이다.
- chart-kit의 y축 라벨 자리는 `style.paddingRight`(기본 64) - 12px다. `10,000,000`부터 앞자리가 잘리는데, 둥근 눈금에서는 잘린 라벨이 전부 같은 글자가 된다. 그래서 `yLabelAreaWidth`가 가장 긴 라벨에 맞춰 `paddingRight`를 넓힌다(상한은 차트 폭의 40%).

시도했다가 버린 것
- "기본값으로" 버튼을 제목 줄 오른쪽에 두기: 390dp 한국어에서는 깔끔했지만 320dp 독일어("Zinseszins-Rechner" + "Zurücksetzen")에서 버튼이 다음 줄로 꺾여, 첫 글자를 치는 순간 히어로와 입력란까지 화면 전체가 48dp 밀렸다. 360dp의 독일어/스페인어와 글꼴 배율을 키운 기기도 같다. 버튼은 칩 아래에 두고 음수 세로 여백으로 빈 띠만 줄였다.
- 통계 라벨을 `Total deposited 55%`처럼 두 단어로 두기: 320dp에서 두 줄이 된다. en/es는 한 단어(`Deposited`, `Aportado`)로 줄였고 퍼센트는 `\u00A0`으로 앞 단어에 묶었다.

web 캡처 (12/22, 12/23 learning에 더해)
- 캡처 도중 레이아웃이 밀리면 Playwright 키 입력이 조용히 빠져 다른 상태가 찍힌다. 캡처가 as-is와 다른 장면이면 스크립트보다 화면 밀림을 먼저 의심한다.

확인하지 못한 것
- Hermes에서 `Intl.NumberFormat`의 `style: 'percent'` 출력(`ResultSummary`의 퍼센트), 음수 여백으로 부모 밖에 나간 "기본값으로" 버튼의 터치 영역, Android 글꼴 폭에서 y축 라벨 자리 어림식(글자당 7px)이 맞는지는 실기기에서 보지 못했다.
