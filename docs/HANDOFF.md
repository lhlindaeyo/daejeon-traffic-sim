# 인수인계: 디자인 → 기능 개발

## 화면 목록

| 화면 | 파일 | 필요한 데이터 (types) | 지금 쓰는 mock |
|---|---|---|---|
| 메인 | `src/pages/MainPage.tsx` | `Intersection[]`, `SimulationStatus` | `src/mocks/intersections.ts` |

## 기능 개발자가 할 일

- [ ] `src/hooks/useIntersections.ts`에서 mock 대신 실제 데이터를 반환하기
- [ ] `src/features/simulation/`에 시뮬레이션 로직 구현
- [ ] `src/features/map/`에 지도 연동
- [ ] `src/services/`에 교통 데이터 API 연결

## 버튼과 동작

| 버튼 | 위치 | 기대 동작 |
|---|---|---|
| 시뮬레이션 시작 | 사이드바 | 시뮬레이션 실행, 상태를 `running`으로 |
