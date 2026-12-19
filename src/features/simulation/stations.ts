// ⚙️ 대여소, 버스 노선, 트럭 출발 위치
import { CELL_M, MAP } from '../traffic-data';
import type { BusLine, BusStop, Depot, Station, StationType, XZ } from '../../types/tashu';

const classify = (name: string): StationType =>
  /공원|수목원|천변|체육|잔디/.test(name)
    ? 'park'
    : /대학|학교|카이스트|KAIST|연구|과학|기술|교육/i.test(name)
      ? 'work'
      : /아파트|빌|단지|마을|주공|타운/.test(name)
        ? 'home'
        : 'hub';

export const STATIONS: Station[] = MAP.st.map(([id, name, dong, x, z, area], i) => ({
  i, id, name, dong, x, z, area, type: classify(name),
}));

export const DONGS = MAP.dong.map((d) => d.n);

/** 두 지점 사이 직선거리(m) */
export const dist = (a: XZ, b: XZ) => Math.hypot(a.x - b.x, a.z - b.z) * CELL_M;

/** 대덕대교를 건너는 구간인지 */
const crosses = (a: BusStop, b: BusStop) =>
  Math.abs(a[1]) < 9 && Math.abs(b[1]) < 9 && a[2] > 4 != b[2] > 4 && Math.min(a[2], b[2]) < -3;

export const BUS_LINES: BusLine[] = MAP.bus.map((l) => {
  const v = l.s[l.s.length - 1][3] / l.run;
  return {
    ...l,
    seg: l.s.slice(1).map((b, k) => {
      const m = b[3] - l.s[k][3];
      return { m, t: m / v, x: crosses(l.s[k], b) };
    }),
  };
});

const stopXZ = (prefix: string): XZ => {
  const s = BUS_LINES.flatMap((b) => b.s).find((t) => t[0].startsWith(prefix))!;
  return { x: s[1], z: s[2] };
};

/** 트럭 출발 위치 */
export const DEPOTS: Depot[] = [
  { name: '타슈관제센터 (외삼동)', x: ((127.3084 - 127.3795) * 89640) / CELL_M, z: (-(36.4035 - 36.372) * 111000) / CELL_M },
  { name: '유성온천역', ...stopXZ('유성온천역') },
  { name: '카이스트', ...stopXZ('카이스트') },
  { name: '대덕대교 남쪽 (만년동)', x: 0.6, z: 9.4 },
];
