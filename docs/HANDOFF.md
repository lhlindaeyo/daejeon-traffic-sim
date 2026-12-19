# 인수인계: 디자인 → 기능 개발

화면은 `design/prototype/tashu-relocation.html` 프로토타입과 똑같이 React로 옮겨 두었습니다.
지금은 수요와 재고가 **예시 수치**이고, 계산은 브라우저 안에서 돌아갑니다.

백엔드 API 제안과 연결 방법은 [README의 9. 백엔드 개발 안내](../README.md#9-백엔드-개발-안내)에 있습니다.

## 화면 목록

| 화면 | 컴포넌트 | 받는 데이터 (src/types/tashu.ts) |
|---|---|---|
| 머리글 | `layout/AppHeader` | 날짜, 시작 시각, 날씨 |
| 작업 조건 | `relocation/WorkConditions` | `TruckSettings`, `DEPOTS` |
| 대여소 찾기 | `relocation/StationFinder` | `Station[]`, `StationInfo[]` |
| 대여소 정보 | `relocation/StationDetail` | `StationDetailData` (1시간 그래프, 추천) |
| 작업 목록 | `relocation/JobList` | `Job`, `Plan` |
| 재생 막대 | `relocation/PlaybackBar` | `ResultSummary` |
| 이동 조건 | `bridge/TripConditions` | `TripSettings`, `PLACES` |
| 비교 카드 | `bridge/RouteCompare` | `Route[]` (버스만 / 재배치 전 / 재배치 후) |
| 경로 단계 | `bridge/RouteSteps` | `Route` |
| 3D 지도 | `map/MapStage` → `features/map/TashuScene` | `SceneView` |

모든 값은 `src/hooks/useTashuSim.ts` 한 곳에서 만들어 화면으로 넘깁니다.

## 기능 개발자가 할 일

- [ ] 실제 대여소 재고 API 연결: `src/services/`에 호출 코드, `mocks/demand.ts`의 `startStock()` 대체
- [ ] 실제 이용내역으로 시간당 대여·반납 예측: `mocks/demand.ts`의 `rates()` 대체
- [ ] 실시간 날씨: `mocks/demand.ts`의 `mockWeather` 대체
- [ ] "실시간" 모드에서 주기적으로 새로고침
- [ ] 버스 배차와 다리 구간 속도를 실제 값으로 (`features/simulation/bridge.ts`)
- [ ] 화면 위 "예시 수치" 칩은 실제 데이터가 붙으면 지우기 (`layout/AppHeader`)

## 지금 계산 기준

- 트럭: 시속 22km, 도로는 직선의 1.3배, 대여소마다 1분 + 대당 0.2분
- 과집: 1시간 내내 7대 넘게 남음 / 부족: 1시간 안에 1명 이상 못 빌림
- 걷기 시속 4.5km, 타슈 시속 12km, 버스 대기는 배차 간격의 절반

## 버튼과 동작

| 버튼 | 위치 | 동작 |
|---|---|---|
| 파란 대여소 누르기 → 주황 대여소 누르기 | 지도·목록 | 작업 추가 |
| 1시간 후 보기 | 작업 목록 | 작업을 반영해 1시간 재생 |
| 재배치 전 / 후 | 재생 막대 | 지도 값 비교 |
| 결과를 계산하세요 | 대덕대교 비교 카드 | 재배치를 실행하고 재배치 후 경로 계산 |
