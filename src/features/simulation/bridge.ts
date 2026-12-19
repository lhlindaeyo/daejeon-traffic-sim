// ⚙️ 대덕대교 시간 비교: 버스만 탈 때와 타슈를 이을 때의 가장 빠른 경로
import { BUS_LINES, STATIONS, dist } from './stations';
import type { BusLine, Leg, Place, Route, Station, XZ } from '../../types/tashu';

const stop = (n: string): XZ => {
  const l = BUS_LINES.flatMap((b) => b.s).filter((s) => s[0] == n);
  return { x: l[0][1], z: l[0][2] };
};

/** 출발·도착 후보: [0] 둔산 쪽, [1] 연구단지 쪽 */
export const PLACES: Place[][] = [
  [['정부대전청사 서문', '정부대전청사서문'], ['갤러리아타임월드', '갤러리아타임월드'], ['대전시청', '대전광역시청'], ['은하수네거리', '은하수네거리']],
  [['대전컨벤션센터', '대전컨벤션센터'], ['국립중앙과학관', '국립중앙과학관'], ['연구단지네거리', '연구단지네거리'], ['대덕고등학교', '대덕고등학교'], ['대덕대학교', '대덕대학교']],
].map((g) => g.map(([n, k]) => ({ n, ...stop(k) })));

/** 걷기 시속 4.5km, 자전거 시속 12km (+ 빌리고 반납 2분), 길은 직선의 1.3배 */
const walk = (a: XZ, b: XZ) => (dist(a, b) * 1.3) / 75;
const ride = (a: XZ, b: XZ) => (dist(a, b) * 1.3) / 200 + 2;
const pt = (s: BusLine['s'][number]): Place => ({ n: s[0], x: s[1], z: s[2] });

/** i번째부터 j번째 정류장까지 버스 시간. 다리 구간은 vb(km/h)로 계산 */
function busT(l: BusLine, i: number, j: number, vb: number) {
  let t = 0;
  for (let k = i; k < j; k++) {
    const g = l.seg[k];
    t += g.x ? g.m / ((vb * 1000) / 60) : g.t;
  }
  return t;
}

/**
 * 가장 빠른 경로. ser가 없으면 버스만, 있으면 그 시각 자전거가 있는 대여소로 타슈를 이음.
 * dep: 출발 시각(분), vb: 다리 구간 버스 속도
 */
export function route(o: Place, d: Place, ser: Float32Array[] | null, dep: number, vb: number): Route | null {
  let best: Route | null = null;
  const put = (legs: Leg[]) => {
    const t = legs.reduce((a, l) => a + l.t, 0);
    if (!best || t < best.t) best = { t, legs };
  };
  const at = (i: number, t: number) => ser![i][Math.min(60, Math.round(dep + t))];
  const near = (p: XZ, r: number, n: number): Station[] =>
    STATIONS.map((s) => ({ s, d: dist(s, p) })).filter((v) => v.d < r).sort((a, b) => a.d - b.d).slice(0, n).map((v) => v.s);
  const dS = ser ? near(d, 650, 4) : [], oS = ser ? near(o, 650, 5) : [];
  for (const l of BUS_LINES) {
    const W = l.H / 2, n = l.s.length;
    for (let i = 0; i < n; i++) {
      const a = pt(l.s[i]), wo = walk(o, a);
      if (!ser) {
        if (wo > 12) continue;
        for (let j = i + 1; j < n; j++) {
          const b = pt(l.s[j]), wd = walk(b, d);
          if (wd > 16) continue;
          put([{ k: 'walk', t: wo, a: o, b: a }, { k: 'wait', t: W, l, a }, { k: 'bus', t: busT(l, i, j, vb), l, a, b, i, j }, { k: 'walk', t: wd, a: b, b: d }]);
        }
        continue;
      }
      // 버스 → 타슈
      if (wo <= 12)
        for (let j = i + 2; j < n; j++) {
          const b = pt(l.s[j]);
          if (dist(b, d) > 3200) continue;
          const t0 = wo + W + busT(l, i, j, vb);
          if (best && t0 > (best as Route).t) break;
          for (const r of near(b, 450, 6)) {
            const w = walk(b, r);
            if (at(r.i, t0 + w) < 1) continue;
            for (const e of dS)
              if (e != r)
                put([{ k: 'walk', t: wo, a: o, b: a }, { k: 'wait', t: W, l, a }, { k: 'bus', t: busT(l, i, j, vb), l, a, b, i, j }, { k: 'walk', t: w, a: b, b: r }, { k: 'bike', t: ride(r, e), a: r, b: e }, { k: 'walk', t: walk(e, d), a: e, b: d }]);
          }
        }
      // 타슈 → 버스
      for (const r of oS) {
        const w = walk(o, r);
        if (at(r.i, w) < 1 || dist(r, a) > 3200) continue;
        for (const e of near(a, 300, 2)) {
          if (e == r) continue;
          const t0 = w + ride(r, e) + walk(e, a) + W;
          if (best && t0 > (best as Route).t) continue;
          for (let j = i + 2; j < n; j++) {
            const b = pt(l.s[j]), wd = walk(b, d);
            if (wd > 16) continue;
            put([{ k: 'walk', t: w, a: o, b: r }, { k: 'bike', t: ride(r, e), a: r, b: e }, { k: 'walk', t: walk(e, a), a: e, b: a }, { k: 'wait', t: W, l, a }, { k: 'bus', t: busT(l, i, j, vb), l, a, b, i, j }, { k: 'walk', t: wd, a: b, b: d }]);
          }
        }
      }
    }
  }
  return best;
}

/** 화면에 보일 구간만 (0.2분 이하는 생략) */
export const visibleLegs = (r: Route) => r.legs.filter((l) => l.t > 0.2);
