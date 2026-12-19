// ⚙️ 연결부: 시뮬레이션 상태를 화면에 넘겨줍니다.
import { useState } from 'react';
import type { SimulationStatus } from '../types/traffic';

export function useSimulation() {
  const [status, setStatus] = useState<SimulationStatus>('idle');

  // TODO(기능 개발): features/simulation의 실제 로직 연결
  const start = () => setStatus('running');

  return { status, start };
}
