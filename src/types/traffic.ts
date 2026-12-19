// 🤝 데이터 모양 약속: 디자인과 기능이 이 모양을 기준으로 작업합니다.
// 바꿀 때는 서로 알려 주세요.

/** 교차로 */
export interface Intersection {
  id: string;
  name: string;
  lat: number;
  lng: number;
  /** 혼잡도: 0(원활) ~ 1(정체) */
  congestion: number;
}

/** 시뮬레이션 상태 */
export type SimulationStatus = 'idle' | 'running' | 'paused' | 'finished';
