# features/simulation

⚙️ 화면과 분리된 순수 계산입니다. React를 쓰지 않습니다.

- `stations.ts`: 대여소 목록, 버스 노선, 트럭 출발 위치, 거리 계산
- `relocation.ts`: 1시간 재고 시뮬레이션, 과집·부족 판정, 트럭 동선 계획
- `bridge.ts`: 대덕대교를 건널 때 버스만 vs 버스+타슈 가장 빠른 경로

수요와 재고는 지금 `src/mocks/demand.ts`의 예시값을 씁니다.
