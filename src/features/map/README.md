# features/map

⚙️ 3D 미니어처 지도 엔진 (three.js)입니다.

- `TashuScene.ts`: 행정동 바닥, 갑천, 도로, 건물·나무(장식), 대덕대교, 대여소 기둥, 트럭, 경로, 라벨
- 화면 상태는 `setView()`로 받아서 그리기만 합니다. 계산은 `features/simulation`에서 합니다.
- 3D 색상은 파일 위쪽 `COLOR`에 모여 있습니다. `src/styles/tokens.css`와 맞춰 주세요.
- React에서는 `src/components/map/MapStage.tsx`가 이 엔진을 띄웁니다.
