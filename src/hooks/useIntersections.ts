// ⚙️ 연결부: 지금은 mock을 반환합니다. 기능 개발자가 실제 데이터로 바꿉니다.
import { mockIntersections } from '../mocks/intersections';
import type { Intersection } from '../types/traffic';

export function useIntersections(): Intersection[] {
  // TODO(기능 개발): services/에서 실제 데이터 가져오기
  return mockIntersections;
}
