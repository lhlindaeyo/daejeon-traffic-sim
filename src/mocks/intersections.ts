// 🎨 가짜 데이터: 기능이 붙기 전까지 화면을 그리는 데 씁니다.
import type { Intersection } from '../types/traffic';

export const mockIntersections: Intersection[] = [
  { id: 'i1', name: '둔산네거리', lat: 36.3518, lng: 127.3786, congestion: 0.8 },
  { id: 'i2', name: '대전역네거리', lat: 36.3324, lng: 127.4342, congestion: 0.5 },
  { id: 'i3', name: '유성온천역네거리', lat: 36.3537, lng: 127.3418, congestion: 0.2 },
];
