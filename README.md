# 대전 교통 시뮬레이터

React + TypeScript + Vite 프로젝트입니다.

## 실행

```bash
npm install
npm run dev
```

## 역할 분담과 폴더 구조

| 표시 | 담당 |
|---|---|
| 🎨 | 디자인 담당 |
| ⚙️ | 기능 개발 담당 |
| 🤝 | 공동 (수정할 때 서로 알리기) |

```
design/               🎨 디자인 원본 (시안 이미지, Figma 링크)
public/               🎨 정적 파일 (아이콘, 로고)
src/
├─ styles/            🎨 디자인 토큰 (색상, 글꼴, 간격)
├─ components/ui/     🎨 버튼, 패널 같은 순수 UI
├─ components/layout/ 🎨 헤더, 사이드바, 화면 배치
├─ pages/             🎨 화면 단위 조립
├─ types/             🤝 데이터 모양 약속 (계약서)
├─ mocks/             🎨 가짜 데이터 (기능 붙기 전까지 사용)
├─ features/          ⚙️ 실제 기능 (simulation, map, traffic-data)
├─ services/          ⚙️ 외부 API 호출
└─ hooks/             ⚙️ 로직과 화면 연결
docs/HANDOFF.md       디자인 → 기능 개발 인수인계 문서
```

## 규칙

1. `components/`와 `pages/`에서는 API를 호출하거나 계산하지 않습니다. props로 받은 데이터를 그리기만 합니다.
2. 데이터 모양은 `src/types/`에 먼저 정하고, 바꿀 때는 서로 알립니다.
3. 기능이 붙으면 `mocks/` 데이터를 `hooks/`의 실제 데이터로 바꿉니다.
