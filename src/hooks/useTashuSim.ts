// ⚙️ 연결부: 화면 상태를 들고 있고, features/simulation으로 계산한 값을 화면이 쓰기 좋은 모양으로 넘겨줍니다.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEPOTS, STATIONS } from '../features/simulation/stations';
import {
  SPAN, clampJobQty, isFixed, jobQty, judge, makeBase, nearOver, plan as makePlan, seedJobs, simulate, totalLost, truckAt,
} from '../features/simulation/relocation';
import { PLACES, route } from '../features/simulation/bridge';
import type { SceneView } from '../features/map/TashuScene';
import { isStatic, staticManifest } from '../services/staticData';
import { mockWeather } from '../mocks/demand';
import { fetchBase, fetchBridge, fetchTraffic, fetchTrafficNet, fetchTrips, fetchWeather } from '../services/tashu';
import type { BridgeSpeed, RemoteBase, TrafficNet, TrafficSlots, TashuTrip, Job, Route, SimResult, StationKind, TripSettings, TruckSettings } from '../types/tashu';

export type Filter = 'all' | StationKind;
export type Tab = 1 | 2;

const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

function buildWorld(date: string, min: number, remote?: RemoteBase | null) {
  const base = makeBase(date, min, remote?.key === `${date} ${min}` ? remote : null);
  const before = simulate(base);
  return { base, before, info: judge(before) };
}

const INITIAL = { date: '2026-10-28', min: 1080 };

export function useTashuSim() {
  /* ───────── 상태 ───────── */
  const [now, setNow] = useState(INITIAL);
  useEffect(() => {
    if (!isStatic) return;
    void staticManifest().then((manifest) => {
      const first = manifest?.dates[0];
      if (first && first !== INITIAL.date) setNow((current) => current === INITIAL ? { ...current, date: first } : current);
    });
  }, []);
  const [mode, setModeS] = useState<0 | 1>(1);
  const [tab, setTabS] = useState<Tab>(1);
  const [truck, setTruck] = useState<TruckSettings>({ from: 1, cap: 20, onb: 0 });
  const [remote, setRemote] = useState<RemoteBase | null>(null);
  const [bridge, setBridge] = useState<BridgeSpeed | null>(null);
  const [trafficNet, setTrafficNet] = useState<TrafficNet | null>(null);
  const [trafficSlots, setTrafficSlots] = useState<TrafficSlots | null>(null);
  const [tashuTrips, setTashuTrips] = useState<TashuTrip[]>([]);
  const [tripSource, setTripSource] = useState('none');
  const [showTraffic, setShowTraffic] = useState(true);
  const [weather, setWeather] = useState(mockWeather);
  const [loading, setLoading] = useState(true);
  const [vbTouched, setVbTouched] = useState(false);
  const world = useMemo(() => buildWorld(now.date, now.min, remote), [now, remote]);
  const { base, before, info } = world;
  const [first] = useState(() => seedJobs(info));
  const [jobs, setJobs] = useState<Job[]>(first.jobs);
  const [hist, setHist] = useState<Job[][]>([]);
  const [sel, setSel] = useState<number | null>(first.sel);
  const [src, setSrc] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [dong, setDong] = useState('');
  const [ran, setRan] = useState<SimResult | null>(null);
  const [t, setT] = useState(0);
  const [ba, setBa] = useState<0 | 1>(1);
  const [playing, setPlaying] = useState(false);
  const [tripSettings, setTrip] = useState<TripSettings>({ dir: 0, po: 3, pd: 0, dep: 30, vb: 10.5 });
  const [card, setCard] = useState<0 | 1 | 2>(2);

  useEffect(() => {
    let obsolete = false;
    void Promise.all([fetchBase(now.date, now.min), fetchBridge(now.date, now.min), fetchWeather(now.date, now.min)])
      .then(([base, speed, text]) => {
        if (obsolete) return;
        setRemote(base);
        setBridge(speed);
        setWeather(text ?? mockWeather);
        setLoading(false);
      });
    return () => { obsolete = true; };
  }, [now]);

  useEffect(() => {
    let obsolete = false;
    void fetchTrafficNet().then((net) => { if (!obsolete) setTrafficNet(net); });
    return () => { obsolete = true; };
  }, []);
  useEffect(() => {
    let obsolete = false;
    void Promise.all([fetchTraffic(now.date, now.min), fetchTrips(now.date, now.min)]).then(([slots, result]) => {
      if (obsolete) return;
      setTrafficSlots(slots);
      setTashuTrips(result?.trips ?? []);
      setTripSource(result?.source ?? 'none');
    });
    return () => { obsolete = true; };
  }, [now]);

  const changed = useCallback(() => {
    setRan(null);
    setT(0);
    setPlaying(false);
  }, []);
  useEffect(() => {
    if (!remote || remote.key !== `${now.date} ${now.min}`) return;
    if (!hist.length) {
      const seed = seedJobs(world.info);
      setJobs(seed.jobs);
      setSel(seed.sel);
      setSrc(null);
    }
    changed();
    // Read the current edit history when a new world arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, remote, world, changed]);

  const depart = now.min + tripSettings.dep;
  const bin = bridge?.by15.find((row) => row.t <= depart && depart < row.t + 15);
  const speed = tripSettings.dir === 0 ? bin?.d0 : bin?.d1;
  const hasSpeed = typeof speed === 'number' && Number.isFinite(speed);
  const vbSource: 'sim' | 'default' | 'user' = vbTouched ? 'user' : hasSpeed ? 'sim' : 'default';
  const trip = { ...tripSettings,
    vb: vbTouched ? tripSettings.vb : hasSpeed ? Math.max(6, Math.min(30, Math.round(speed * 2) / 2)) : 10.5 };
  const dataLabel = !remote ? '예시 수치' : remote.representative ? '추정값(대표일)' : remote.source === 'tashu-api' ? '실시간'
    : remote.source === 'sumo-demo' ? '시뮬레이션(데모)' : '추정값';

  /* ───────── 재생 (1분 = 0.11초) ───────── */
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setT((v) => Math.min(SPAN, v + 1)), 110);
    return () => clearInterval(id);
  }, [playing]);
  useEffect(() => {
    if (playing && t >= SPAN) setPlaying(false);
  }, [playing, t]);

  /* ───────── 계산 ───────── */
  const plan = useMemo(() => makePlan(jobs, truck), [jobs, truck]);
  const cur = ran ? (ba ? ran : before) : before;
  const value = useCallback((i: number) => cur.ser[i][t], [cur, t]);
  const status = useCallback(
    (i: number): StationKind => (ran && ba && t == SPAN && isFixed(i, info, before, ran) ? 'ok' : info[i].k),
    [ran, ba, t, info, before],
  );
  const shown = useCallback((i: number) => (!dong || STATIONS[i].area == dong) && (filter == 'all' || info[i].k == filter), [dong, filter, info]);
  const used = useMemo(() => new Set(jobs.flatMap((j) => (j.a != null ? [j.a, j.b] : [j.b]))), [jobs]);

  /* ───────── 동작 ───────── */
  const save = () => setHist((h) => [...h, jobs]);

  const reset = (date: string, min: number) => {
    const w = buildWorld(date, min);
    const s = seedJobs(w.info);
    setNow({ date, min });
    setRemote(null);
    setBridge(null);
    setTrafficSlots(null);
    setTashuTrips([]);
    setTripSource('none');
    setWeather(mockWeather);
    setLoading(true);
    setVbTouched(false);
    setJobs(s.jobs);
    setHist([]);
    setSel(s.sel);
    setSrc(null);
    changed();
  };

  const addJob = (a: number | null, b: number) => {
    if (a == b) return;
    save();
    setJobs([...jobs, { a, b, q: jobQty(a, b, info, truck) }]);
    setSrc(null);
    setSel(b);
    changed();
  };

  /** 지도나 목록에서 대여소 누르기: 싣는 중이면 그 대여소를 채움 */
  const pick = (i: number) => {
    if (src != null && i != src && info[i].k != 'over') return addJob(src, i);
    setSel(i);
    setSrc(info[i].k == 'over' ? i : null);
  };

  const run = (anim = true) => {
    setRan(simulate(base, plan.ev.filter((e) => e.t <= SPAN)));
    setBa(1);
    setSrc(null);
    if (anim && !calm()) {
      setT(0);
      setPlaying(true);
    } else {
      setT(SPAN);
      setPlaying(false);
    }
  };

  const actions = {
    setTab(n: Tab) {
      setTabS(n);
      setPlaying(false);
      if (n == 2) {
        if (ran) setT(SPAN);
        setCard(ran ? 2 : 1);
      }
    },
    setMode(m: 0 | 1) {
      if (isStatic && m === 0) return;
      setModeS(m);
      if (m) return reset(now.date, now.min);
      const kst = new Date(Date.now() + 9 * 3600 * 1000);
      const min = Math.floor((kst.getUTCHours() * 60 + kst.getUTCMinutes()) / 10) * 10;
      reset(kst.toISOString().slice(0, 10), Math.max(300, Math.min(1370, min)));
    },
    setDate: (date: string) => date && reset(date, now.min),
    setTime: (min: number) => reset(now.date, min),
    setFrom(from: number) {
      setTruck({ ...truck, from });
      changed();
    },
    stepCap(d: number) {
      const cap = Math.max(5, Math.min(40, truck.cap + d));
      setTruck({ ...truck, cap, onb: Math.min(truck.onb, cap) });
      changed();
    },
    stepOnb(d: number) {
      setTruck({ ...truck, onb: Math.max(0, Math.min(truck.cap, truck.onb + d)) });
      changed();
    },
    setFilter,
    setDong,
    pick,
    addJob,
    /** 선택한 과집 대여소에서 싣기 시작 */
    startLoad: () => setSrc(sel),
    cancelLoad: () => setSrc(null),
    stepJob(k: number, d: number) {
      save();
      setJobs(jobs.map((j, n) => (n == k ? { ...j, q: clampJobQty(j, j.q + d, info, truck) } : j)));
      changed();
    },
    deleteJob(k: number) {
      save();
      setJobs(jobs.filter((_, n) => n != k));
      changed();
    },
    undo() {
      if (!hist.length) return;
      setJobs(hist[hist.length - 1]);
      setHist(hist.slice(0, -1));
      changed();
    },
    run,
    togglePlay() {
      if (playing) return setPlaying(false);
      if (t >= SPAN) setT(0);
      setPlaying(true);
    },
    seek(v: number) {
      setPlaying(false);
      setT(v);
    },
    setBa,
    setDir(dir: 0 | 1) {
      if (dir != trip.dir) setTrip((value) => ({ ...value, dir, po: value.pd, pd: value.po }));
    },
    setTrip(p: Partial<TripSettings>) {
      if (p.vb !== undefined) setVbTouched(true);
      setTrip((value) => ({ ...value, ...p }));
    },
    chooseCard(k: 0 | 1 | 2) {
      if (k == 2 && !ran) {
        run(false);
        setCard(2);
      } else if (routes[k]) setCard(k);
    },
  };

  /* ───────── 탭 1 화면 값 ───────── */
  const rows = useMemo(() => {
    const w = (i: number) => (info[i].k == 'short' ? 100 + info[i].u : info[i].k == 'over' ? info[i].mv : -1);
    return STATIONS.filter((s) => shown(s.i)).sort((a, b) => w(b.i) - w(a.i));
  }, [shown, info]);
  const counts = useMemo(() => {
    const inDong = STATIONS.filter((s) => !dong || s.area == dong);
    return { all: inDong.length, over: inDong.filter((s) => info[s.i].k == 'over').length, short: inDong.filter((s) => info[s.i].k == 'short').length };
  }, [dong, info]);

  const truckOnboardLeft = truck.onb - jobs.filter((j) => j.a == null).reduce((n, j) => n + j.q, 0);
  const shown60 = ran && ba ? ran : before;
  const detail =
    sel == null
      ? null
      : {
          station: STATIONS[sel],
          info: info[sel],
          base: base[sel],
          before: before.ser[sel],
          after: shown60 != before ? shown60.ser[sel] : null,
          in60: shown60.ser[sel][SPAN],
          lost60: shown60.lost[sel][SPAN],
          loading: src == sel,
          canPickFrom: info[sel].k == 'short' && src == null,
          truckBikes: truckOnboardLeft > 0 ? Math.min(truckOnboardLeft, info[sel].need) : 0,
          near: info[sel].k == 'short' ? nearOver(sel, info, jobs) : [],
        };

  const summary = ran && {
    lostBefore: totalLost(before),
    lostAfter: totalLost(ran),
    fixed: info.filter((_, i) => isFixed(i, info, before, ran)).length,
    short: info.filter((v) => v.k == 'short').length,
    moved: plan.js.filter((j) => j.end <= SPAN).reduce((n, j) => n + j.q, 0),
    truckMin: Math.round(plan.end),
  };

  /* ───────── 탭 2 화면 값 ───────── */
  const origin = PLACES[trip.dir][trip.po], dest = PLACES[1 - trip.dir][trip.pd];
  const routes = useMemo<(Route | null)[]>(
    () => (tab == 2 ? [route(origin, dest, null, trip.dep, trip.vb), route(origin, dest, before.ser, trip.dep, trip.vb), ran ? route(origin, dest, ran.ser, trip.dep, trip.vb) : null] : [null, null, null]),
    [tab, origin, dest, trip.dep, trip.vb, before, ran],
  );
  const activeCard: 0 | 1 | 2 = routes[card] ? card : routes[1] ? 1 : 0;

  /* ───────── 3D 지도에 넘길 값 ───────── */
  const sceneView = useMemo<SceneView>(
    () => ({
      tab,
      traffic: trafficNet && trafficSlots ? { net: trafficNet, slots: trafficSlots, startMin: now.min } : null,
      trips: tashuTrips,
      clock: tab === 1 ? t : trip.dep,
      showTraffic,
      value,
      status,
      visible: (i) => tab == 2 || shown(i) || used.has(i),
      unmet: (i) => info[i].u,
      jobs,
      depot: DEPOTS[truck.from],
      truck: truckAt(plan.path, ran && ba ? t : 0),
      selected: sel,
      source: src,
      route: tab == 2 ? routes[activeCard] : null,
      origin,
      dest,
    }),
    [tab, trafficNet, trafficSlots, now.min, tashuTrips, showTraffic, trip.dep, value, status, shown, used, info, jobs, truck.from, plan, ran, ba, t, sel, src, routes, activeCard, origin, dest],
  );

  return {
    now, mode, tab, truck, jobs, canUndo: hist.length > 0, sel, src, filter, dong, ran, t, ba, playing, trip,
    info, base, plan, rows, counts, detail, summary,
    routes, activeCard, origin, dest,
    dataLabel, weather, loading, vbSource, tripSource, setShowTraffic,
    sceneView, actions,
  };
}

export type TashuSim = ReturnType<typeof useTashuSim>;
