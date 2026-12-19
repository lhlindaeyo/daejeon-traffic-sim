// 🎨→⚙️ 예시 수요와 재고: 지금은 대여소 id로 만든 그럴듯한 가짜 값입니다.
// 기능 개발자는 실제 이용내역으로 만든 값으로 rates()와 startStock()만 바꿔 끼우면 됩니다.
import type { Station } from '../types/tashu';

const hash = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};
const G = (h: number, c: number, w: number) => Math.exp(-(((h - c) / w) ** 2));

/** 시간당 예상 대여(o)와 반납(r) */
export function rates(s: Station, date: string, h: number): { o: number; r: number } {
  const weekend = [0, 6].includes(new Date(date + 'T00:00').getDay());
  const k = weekend ? 0.4 : 1;
  const am = G(h, 8.3, 1.1) * k;
  const pm = G(h, 18.4, 1.4) * k;
  const m = 0.7 + 8 * hash(s.id + 'm') ** 5;
  const b = 0.75 + 0.5 * hash(s.id + 'b');
  let o: number, r: number;
  if (s.type == 'home') {
    o = 0.5 + 2.4 * am + 0.7 * pm;
    r = 0.5 + 0.6 * am + 2.4 * pm;
  } else if (s.type == 'work') {
    o = 0.5 + 0.5 * am + 2.6 * pm;
    r = 0.5 + 2.6 * am + 0.6 * pm;
  } else if (s.type == 'park') {
    o = 0.6 + (weekend ? 2.4 : 1.2) * G(h, 16, 3);
    r = o * 0.95;
  } else {
    o = 0.7 + 1.5 * am + 1.6 * pm;
    r = 0.7 + 1.4 * am + 1.3 * pm;
  }
  if (s.dong == '만년동' && s.type != 'park') {
    o = o * (1 + 0.8 * pm) + 2.5 * pm;
    r *= 0.7;
  }
  return { o: Math.min(18, o * m * b), r: Math.min(18, r * m * (2 - b) * 0.9) };
}

/** 시작 시점 자전거 수 */
export function startStock(s: Station, date: string, h: number): number {
  let v = 22 * hash(s.id + date + Math.floor(h / 3)) ** 2.2;
  if (s.dong == '만년동' && s.type != 'park') v *= 0.12;
  return Math.round(v);
}

/** 화면 머리글에 보이는 날씨 (예시) */
export const mockWeather = '맑음 14°C';
