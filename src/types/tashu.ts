// 🤝 데이터 모양 약속: 디자인(화면)과 기능(계산)이 이 모양을 기준으로 작업합니다.
// 바꿀 때는 서로 알려 주세요.

/** 지도 좌표. 지도 1칸 = 40m, x는 동쪽, z는 남쪽 */
export interface XZ {
  x: number;
  z: number;
}
export type Pt = [number, number];

/* ───────── 지도 원본 데이터 (features/traffic-data/yuseong.json) ───────── */

/** 버스 정류장: [이름, x, z, 기점에서 거리(m)] */
export type BusStop = [string, number, number, number];

export interface BusLineRaw {
  /** 노선 번호 */
  no: string;
  /** 배차 간격(분) */
  H: number;
  /** 기점→종점 운행 시간(분) */
  run: number;
  s: BusStop[];
}

export interface MapData {
  /** 행정동: n 이름, o 바깥 경계, i 안쪽 바닥 */
  dong: { n: string; o: Pt[][]; i: Pt[][] }[];
  /** 갑천 중심선 */
  river: Pt[][];
  /** 대여소: [id, 이름, 동, x, z, 묶음 동] */
  st: [string, string, string, number, number, string][];
  /** 도로 조각: [x1, z1, x2, z2] */
  roads: [number, number, number, number][];
  bus: BusLineRaw[];
  /** 장식 건물: [x, z, 가로, 세로, 높이, 회전] */
  bld: [number, number, number, number, number, number][];
  /** 장식 나무: [x, z, 크기] */
  tree: [number, number, number][];
}

/* ───────── 대여소와 재배치 ───────── */

export type StationType = 'park' | 'work' | 'home' | 'hub';
/** over 과집(자전거가 남음), short 부족, ok 적정 */
export type StationKind = 'over' | 'short' | 'ok';

export interface Station extends XZ {
  /** 배열 순번 */
  i: number;
  id: string;
  name: string;
  dong: string;
  /** 동 선택 필터에 쓰는 묶음 동 */
  area: string;
  type: StationType;
}

/** 시작 시점의 재고와 1시간 예상 수요 */
export interface StationBase {
  /** 지금 자전거 수 */
  n: number;
  /** 시간당 예상 대여 */
  o: number;
  /** 시간당 예상 반납 */
  r: number;
}

/** 1시간 시뮬레이션으로 본 대여소 판정 */
export interface StationInfo {
  /** 1시간 동안 못 빌리는 건수 */
  u: number;
  /** 옮겨도 되는 대수 */
  mv: number;
  /** 채워야 하는 대수 */
  need: number;
  k: StationKind;
}

/** 분 단위(0~60) 대여소별 자전거 수와 누적 못 빌린 건수 */
export interface SimResult {
  ser: Float32Array[];
  lost: Float32Array[];
}

/** 재배치 작업: a에서 싣고 b에 내림. a가 null이면 트럭에 이미 실은 자전거 */
export interface Job {
  a: number | null;
  b: number;
  q: number;
}

export interface TruckSettings {
  /** 출발 위치(DEPOTS 순번) */
  from: number;
  /** 최대 적재 */
  cap: number;
  /** 이미 실은 자전거 */
  onb: number;
}

export interface Depot extends XZ {
  name: string;
}

export interface Plan {
  /** 대여소별 싣기(-)·내리기(+) 시점 */
  ev: { i: number; t: number; q: number }[];
  /** 트럭 동선 */
  path: (XZ & { t: number })[];
  /** 작업별 실제 대수와 끝나는 시각(분) */
  js: { q: number; end: number }[];
  end: number;
}

/* ───────── 대덕대교 시간 비교 ───────── */

export interface Place extends XZ {
  n: string;
}

export interface BusLine extends BusLineRaw {
  /** 정류장 사이 구간: m 거리, t 평소 시간(분), x 대덕대교를 건너는지 */
  seg: { m: number; t: number; x: boolean }[];
}

export type LegKind = 'walk' | 'wait' | 'bus' | 'bike';

export type Leg =
  | { k: 'walk'; t: number; a: Place | Station; b: Place | Station }
  | { k: 'wait'; t: number; l: BusLine; a: Place }
  | { k: 'bus'; t: number; l: BusLine; a: Place; b: Place; i: number; j: number }
  | { k: 'bike'; t: number; a: Station; b: Station };

export interface Route {
  /** 총 시간(분) */
  t: number;
  legs: Leg[];
}

export interface TripSettings {
  /** 0: 둔산→연구단지, 1: 반대 */
  dir: 0 | 1;
  /** 출발지 순번 */
  po: number;
  /** 도착지 순번 */
  pd: number;
  /** 출발 시각(시작 시각부터 분) */
  dep: number;
  /** 다리 구간 버스 속도(km/h) */
  vb: number;
}

export type DataSource = 'mock' | 'history-reconstructed' | 'typical' | 'sumo-demo' | 'tashu-api';
export interface RemoteBase {
  key: string;
  byId: Record<string, StationBase>;
  source: DataSource;
  estimated: boolean;
  representative?: boolean;
}
export interface BridgeSpeed {
  scenario: 'pre' | 'post';
  by15: { t: number; d0: number | null; d1: number | null }[];
}

export interface TrafficNet {
  edges: { id: string; name: string; lanes: number; len_m: number; vfree_kmh: number; pts: [number, number][] }[];
}
export interface TrafficSlots {
  scenario: 'pre' | 'post';
  source: 'sumo-demo' | 'none';
  slot_min: number;
  slots: { t: string; lv: number[]; v: (number | null)[]; q: number[] }[];
}
export interface TashuTrip { a: string; b: string; t0: number; t1: number }
