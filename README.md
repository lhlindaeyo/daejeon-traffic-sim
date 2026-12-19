# 타슈로 재배치 시뮬레이터

대전 유성구 타슈(공공자전거) 재배치 기사용 3D 대시보드입니다.

- **재배치 탭**: 자전거가 남는 과집 대여소(파랑)에서 싣고 부족 대여소(주황)에 내리는 작업을 짜고, 1시간 후 결과를 재생합니다.
- **대덕대교 시간 비교 탭**: 대덕대교를 건널 때 버스만 탄 시간과 타슈를 이은 시간을 비교합니다.

React + TypeScript + Vite + three.js 프로젝트입니다. 지금 수요와 재고는 **예시 수치**입니다.

## 실행

```bash
npm install
npm run dev
```

디자인 원본 프로토타입은 개발 서버에서 `/design/prototype/tashu-relocation.html`로 열 수 있습니다.

## 역할 분담과 폴더 구조

| 표시 | 담당 |
|---|---|
| 🎨 | 디자인 담당 |
| ⚙️ | 기능 개발 담당 |
| 🤝 | 공동 (수정할 때 서로 알리기) |

```
design/
└─ prototype/             🎨 디자인 원본 (한 파일로 동작하는 HTML 프로토타입)
public/                   🎨 로고
src/
├─ styles/                🎨 디자인 토큰 (tokens.css: 색, 글꼴, 그림자)
├─ components/
│  ├─ ui/                 🎨 패널, 버튼, 탭, − 숫자 + , 칩
│  ├─ layout/             🎨 머리글, 화면 배치
│  ├─ map/                🎨 3D 지도 무대, 확대 버튼, 안내 말풍선
│  ├─ relocation/         🎨 재배치 탭 패널 (작업 조건, 대여소 찾기, 대여소 정보, 작업 목록, 재생 막대)
│  └─ bridge/             🎨 대덕대교 탭 패널 (이동 조건, 경로 단계, 비교 카드)
├─ pages/                 🎨 화면 조립 (SimulatorPage)
├─ types/                 🤝 데이터 모양 약속 (tashu.ts)
├─ mocks/                 🎨→⚙️ 예시 수요·재고 (실제 데이터로 바꿀 곳)
├─ features/
│  ├─ simulation/         ⚙️ 재고 시뮬레이션, 판정, 트럭 동선, 대덕대교 경로 계산
│  ├─ map/                ⚙️ three.js 3D 지도 엔진
│  └─ traffic-data/       ⚙️ 행정동·대여소·도로·버스 노선 원본 데이터
├─ services/              ⚙️ 외부 API 호출 (아직 비어 있음)
├─ hooks/                 ⚙️ 화면 상태와 계산 연결 (useTashuSim)
└─ utils/                 시각 표시 같은 작은 도우미
docs/HANDOFF.md           디자인 → 기능 개발 인수인계 문서
```

## 규칙

1. `components/`와 `pages/`에서는 계산하지 않습니다. props로 받은 값을 그리기만 합니다.
2. 데이터 모양은 `src/types/tashu.ts`에 먼저 정하고, 바꿀 때는 서로 알립니다.
3. 색은 `src/styles/tokens.css`에서만 정합니다. 3D 색은 `features/map/TashuScene.ts` 위쪽 `COLOR`에 있으니 같이 맞춥니다.

행정동 경계: 통계청 SGIS, vuski/admdongkor (CC BY 4.0). 건물과 나무는 장식입니다.
