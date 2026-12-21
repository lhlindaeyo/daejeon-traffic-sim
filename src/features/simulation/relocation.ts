// ⚙️ 재배치 계산: 화면과 분리된 순수 함수들입니다.
import { rates, startStock } from '../../mocks/demand';
import { DEPOTS, STATIONS, dist } from './stations';
import type { Job, Plan, RemoteBase, SimResult, StationBase, StationInfo, TruckSettings } from '../../types/tashu';

/** 시뮬레이션 길이(분) */
export const SPAN = 60;

/** 시작 시점의 재고와 수요 */
export function makeBase(date: string, min: number, remote?: RemoteBase | null): StationBase[] {
  if (remote) return STATIONS.map((s) => remote.byId[s.id] ?? { n: 0, o: 0, r: 0 });
  const h = min / 60;
  return STATIONS.map((s) => ({ n: startStock(s, date, h), ...rates(s, date, h + 0.5) }));
}

/** 1분 단위로 1시간 동안 자전거 수를 계산. events는 트럭이 싣고(-) 내리는(+) 시점 */
export function simulate(base: StationBase[], events: Plan['ev'] = []): SimResult {
  const ser = base.map(() => new Float32Array(SPAN + 1));
  const lost = base.map(() => new Float32Array(SPAN + 1));
  base.forEach((b, i) => {
    let s = b.n, u = 0;
    const ev = events.filter((e) => e.i == i);
    for (let t = 0; t <= SPAN; t++) {
      for (const e of ev) if (Math.ceil(e.t) == t) s = e.q < 0 ? Math.max(0, s + e.q) : s + e.q;
      ser[i][t] = s;
      lost[i][t] = u;
      s += b.r / 60;
      const w = b.o / 60;
      if (s >= w) s -= w;
      else {
        u += w - s;
        s = 0;
      }
    }
  });
  return { ser, lost };
}

/** 대여소마다 과집·부족·적정 판정 */
export function judge(before: SimResult): StationInfo[] {
  return STATIONS.map((_, i) => {
    const u = before.lost[i][SPAN];
    const lo = Math.min(...before.ser[i]);
    const mv = Math.max(0, Math.floor(lo - 3));
    return { u, mv, need: Math.max(1, Math.ceil(u + 1)), k: u >= 1 ? 'short' : mv >= 7 ? 'over' : 'ok' };
  });
}

/** 트럭 동선과 시각. 트럭은 시속 22km(분당 367m), 도로는 직선의 1.3배로 잡음 */
export function plan(jobs: Job[], truck: TruckSettings): Plan {
  let p = { x: DEPOTS[truck.from].x, z: DEPOTS[truck.from].z }, t = 0, on = truck.onb;
  const ev: Plan['ev'] = [], path: Plan['path'] = [{ t: 0, ...p }];
  const go = (s: { x: number; z: number }) => {
    t += (dist(p, s) * 1.3) / 367;
    p = { x: s.x, z: s.z };
    path.push({ t, ...p });
  };
  const hold = (m: number) => {
    t += m;
    path.push({ t, ...p });
  };
  const js = jobs.map((j) => {
    let q = j.q;
    if (j.a != null) {
      q = Math.min(q, truck.cap - on);
      go(STATIONS[j.a]);
      hold(1 + q * 0.2);
      ev.push({ i: j.a, t, q: -q });
    } else {
      q = Math.min(q, on);
      on -= q;
    }
    go(STATIONS[j.b]);
    hold(1 + q * 0.2);
    ev.push({ i: j.b, t, q });
    return { q, end: t };
  });
  return { ev, path, js, end: t };
}

/** t분에 트럭이 있는 곳과 방향 */
export function truckAt(path: Plan['path'], t: number) {
  if (path.length < 2) return { x: path[0].x, z: path[0].z, r: 0 };
  let i = 1;
  while (i < path.length - 1 && path[i].t < t) i++;
  const a = path[i - 1], b = path[i];
  const f = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t || 1)));
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, r: -Math.atan2(b.z - a.z, b.x - a.x) };
}

/** 부족 대여소 i에 가져올 만한 가까운 과집 대여소 3곳 */
export function nearOver(i: number, info: StationInfo[], jobs: Job[]) {
  return STATIONS.filter((s) => info[s.i].k == 'over' && !jobs.some((j) => j.a == s.i))
    .map((s) => ({ s, d: dist(s, STATIONS[i]), q: Math.min(info[s.i].mv, info[i].need + 2) }))
    .sort((a, b) => a.d - a.q * 120 - (b.d - b.q * 120))
    .slice(0, 3);
}

/** 새 작업의 기본 대수 */
export function jobQty(a: number | null, b: number, info: StationInfo[], truck: TruckSettings) {
  const q = a == null ? Math.min(truck.onb, info[b].need) : Math.min(info[a].mv, Math.max(3, info[b].need + 2), truck.cap);
  return Math.max(1, q);
}

/** 작업 대수 조절 범위 */
export function clampJobQty(j: Job, q: number, info: StationInfo[], truck: TruckSettings) {
  return Math.max(1, Math.min(truck.cap, j.a != null ? Math.max(1, info[j.a].mv) : truck.onb, q));
}

/** 처음 열었을 때 보여 줄 예시 작업: 대덕대교 남쪽 만년동의 부족 대여소 2곳을 채움 */
export function seedJobs(info: StationInfo[]): { jobs: Job[]; sel: number | null } {
  const c = STATIONS.filter((s) => info[s.i].k == 'short' && s.dong == '만년동')
    .sort((a, b) => dist(a, { x: 0.6, z: 9 }) - dist(b, { x: 0.6, z: 9 }))
    .slice(0, 2);
  const jobs: Job[] = [];
  for (const s of c) {
    const r = nearOver(s.i, info, jobs)[0];
    if (r) jobs.push({ a: r.s.i, b: s.i, q: Math.min(info[r.s.i].mv, info[s.i].need + 3) });
  }
  return { jobs, sel: c[0] ? c[0].i : null };
}

/** 1시간 동안 못 빌린 건수 합 */
export const totalLost = (r: SimResult) => r.lost.reduce((n, l) => n + l[SPAN], 0);

/** 재배치로 부족이 풀린 대여소인지 */
export const isFixed = (i: number, info: StationInfo[], before: SimResult, ran: SimResult) =>
  info[i].k == 'short' && before.ser[i][SPAN] < 1 && ran.ser[i][SPAN] >= 1;
