// ⚙️ 3D 미니어처 지도 엔진 (three.js). 색과 모양 같은 디자인 값은 위쪽 COLOR에 모아 두었습니다.
// 화면 상태는 setView()로 받아서 그리기만 하고, 계산은 하지 않습니다.
import * as T from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAP } from '../traffic-data';
import { TrafficLayer } from './TrafficLayer';
import { STATIONS } from '../simulation/stations';
import type { Job, Place, Route, StationKind, TashuTrip, TrafficNet, TrafficSlots, XZ } from '../../types/tashu';

/** 🎨 3D 색상 (src/styles/tokens.css와 맞춤) */
const COLOR = {
  blue: '#0A8BD0',
  blued: '#0068A8',
  orange: '#F2A83A',
  gray: '#AEBBC7',
  floor: '#CFE6F5',
  ink: '#1B2430',
  tire: '#31465A',
  water: '#4FB4E8',
  ground: '#F3F8FB',
  fog: '#EDF5FA',
};

export interface SceneView {
  tab: 1 | 2;
  traffic: { net: TrafficNet; slots: TrafficSlots; startMin: number } | null;
  trips: TashuTrip[];
  clock: number;
  showTraffic: boolean;
  /** 지금 시각 자전거 수 */
  value: (i: number) => number;
  /** 지금 시각 판정 */
  status: (i: number) => StationKind;
  /** 흐리게 하지 않고 보여 줄지 (필터, 작업에 쓰인 대여소) */
  visible: (i: number) => boolean;
  /** 1시간 동안 못 빌리는 건수 (기다리는 사람 수로 표시) */
  unmet: (i: number) => number;
  // 탭 1: 재배치
  jobs: Job[];
  depot: XZ;
  truck: XZ & { r: number };
  selected: number | null;
  source: number | null;
  // 탭 2: 대덕대교 시간 비교
  route: Route | null;
  origin: Place | null;
  dest: Place | null;
}

interface Tag {
  c: string;
  t?: string;
  i?: number;
  x: number;
  z: number;
  y?: number;
  lo?: number;
}
interface DashPath {
  dot?: boolean;
  c: string;
  pts: T.Vector3[];
}

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** 대덕대교 위를 지나는 길 */
const GATE: XZ[] = [{ x: 0.3, z: 5 }, { x: 0, z: 2.4 }, { x: -0.3, z: -4.8 }, { x: -0.4, z: -7.5 }];

export class TashuScene {
  onPick: (i: number) => void = () => {};

  private R: T.WebGLRenderer;
  private sc = new T.Scene();
  private cam = new T.PerspectiveCamera(32, 1, 1, 1600);
  private ctl: MapControls;
  private sun = new T.DirectionalLight('#FFFDF8', 2.3);
  private O = new T.Object3D();
  private calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  private pad!: T.InstancedMesh;
  private col!: T.InstancedMesh;
  private cap!: T.InstancedMesh;
  private hit!: T.InstancedMesh;
  private ppl!: T.InstancedMesh;
  private bikes!: T.InstancedMesh;
  private dash!: T.InstancedMesh;
  private truck!: T.Mesh;
  private busM!: T.Mesh;
  private rider!: T.Mesh;
  private ring!: T.Mesh;
  private traffic!: TrafficLayer;
  private decorativeRoads!: T.InstancedMesh;
  private KC = { over: new T.Color(COLOR.blue), short: new T.Color(COLOR.orange), ok: new T.Color(COLOR.gray) };

  private view: SceneView | null = null;
  private K = 1;
  private lastK = 0;
  private lastT = V(1e9, 0, 0);
  private dirty = 3;
  private shade = true;
  private paths: DashPath[] = [];
  private movers: { o: T.Mesh; pts: T.Vector3[]; len: number[] }[] = [];
  private tags: Tag[] = [];
  private fly: { t: T.Vector3; p: T.Vector3; t0: T.Vector3; p0: T.Vector3; s: number } | null = null;
  private raf = 0;
  private ro: ResizeObserver;
  private down: [number, number] | null = null;
  private q = V(0, 0, 0);

  constructor(private stage: HTMLElement, private lb: HTMLElement) {
    const R = (this.R = new T.WebGLRenderer({ antialias: true, alpha: true }));
    R.setPixelRatio(Math.min(devicePixelRatio, 2));
    R.shadowMap.enabled = true;
    R.shadowMap.type = T.PCFSoftShadowMap;
    R.shadowMap.autoUpdate = false;
    R.toneMapping = T.NeutralToneMapping;
    R.toneMappingExposure = 1.02;
    stage.prepend(R.domElement);

    const { sc, cam, sun } = this;
    sc.fog = new T.Fog(COLOR.fog, 260, 760);
    const ctl = (this.ctl = new MapControls(cam, R.domElement));
    ctl.enableDamping = !this.calm;
    ctl.dampingFactor = 0.12;
    ctl.minDistance = 24;
    ctl.maxDistance = 620;
    ctl.minPolarAngle = 0.2;
    ctl.maxPolarAngle = 1.15;
    ctl.zoomToCursor = true;
    ctl.addEventListener('change', this.kick);

    sc.add(new T.HemisphereLight('#ffffff', '#BFDDF2', 2.1));
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.06;
    sc.add(sun, sun.target);

    this.build();

    R.domElement.addEventListener('pointerdown', this.onDown);
    R.domElement.addEventListener('pointerup', this.onUp);
    this.ro = new ResizeObserver(this.size);
    this.ro.observe(stage);
    this.size();
    cam.position.set(-120, 190, 170);
    ctl.target.set(-42, 0, 4);
    this.raf = requestAnimationFrame(this.frame);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.ctl.dispose();
    this.R.domElement.removeEventListener('pointerdown', this.onDown);
    this.R.domElement.removeEventListener('pointerup', this.onUp);
    this.sc.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      }
    });
    this.R.dispose();
    this.R.domElement.remove();
    this.lb.innerHTML = '';
  }

  /* ───────── 장면 만들기 ───────── */
  private mat = (c: string, o: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.62, ...o });
  private add = (g: T.BufferGeometry, m: T.Material, cast = true) => {
    const a = new T.Mesh(g, m);
    a.castShadow = cast;
    a.receiveShadow = true;
    this.sc.add(a);
    return a;
  };
  private inst = (g: T.BufferGeometry, m: T.Material, n: number, cast = true) => {
    const a = new T.InstancedMesh(g, m, n);
    a.castShadow = cast;
    a.receiveShadow = true;
    a.frustumCulled = false;
    this.sc.add(a);
    return a;
  };
  private put(a: T.InstancedMesh, i: number, x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, ry = 0) {
    const O = this.O;
    O.position.set(x, y, z);
    O.rotation.set(0, ry, 0);
    O.scale.set(sx, sy, sz);
    O.updateMatrix();
    a.setMatrixAt(i, O.matrix);
  }

  private build() {
    const { mat, add, inst } = this;
    const tint = (g: T.BufferGeometry, c: string) => {
      const k = new T.Color(c);
      g = g.index ? g.toNonIndexed() : g;
      const n = g.attributes.position.count, b = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) k.toArray(b, i * 3);
      g.setAttribute('color', new T.BufferAttribute(b, 3));
      g.deleteAttribute('uv');
      return g;
    };
    const bx = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => tint(new T.BoxGeometry(w, h, d).translate(x, y, z), c);
    const vc = mat('#fff', { vertexColors: true });
    const merge = (gs: T.BufferGeometry[]) => mergeGeometries(gs)!;

    add(new T.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), mat(COLOR.ground), false);

    // 행정동: 하늘색 바닥 + 흰 테두리
    const shp = (r: number[][], h?: number[][][]) => {
      const v = (p: number[][]) => p.map(([x, z]) => new T.Vector2(x, -z));
      const s = new T.Shape(v(r));
      for (const q of h || []) s.holes.push(new T.Path(v(q)));
      return s;
    };
    const ext = (s: T.Shape, d: number) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).rotateX(-Math.PI / 2);
    for (const d of MAP.dong) {
      const floor = mat(COLOR.floor);
      for (const r of d.i) add(ext(shp(r), 0.4), floor, false);
      const one = d.o.length == d.i.length;
      d.o.forEach((r, k) => add(ext(shp(r, one ? [d.i[k]] : k ? [] : d.i), 1.25), mat('#FFFFFF')));
    }

    // 갑천
    for (const l of MAP.river) {
      const p: number[] = [], ix: number[] = [];
      l.forEach((c, i) => {
        const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)];
        const n = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / n) * 1.75, nz = ((b[0] - a[0]) / n) * 1.75;
        p.push(c[0] + nx, 0.16, c[1] + nz, c[0] - nx, 0.16, c[1] - nz);
        if (i) ix.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
      });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      add(g, mat(COLOR.water, { roughness: 0.15, side: T.DoubleSide, emissive: COLOR.blue, emissiveIntensity: 0.25 }), false);
    }

    // 도로
    const road = this.decorativeRoads = inst(new T.BoxGeometry(1, 0.05, 0.62), mat('#FFFFFF'), MAP.roads.length, false);
    MAP.roads.forEach(([a, b, c, d], i) => this.put(road, i, (a + c) / 2, 0.42, (b + d) / 2, Math.hypot(c - a, d - b) + 0.5, 1, 1, -Math.atan2(d - b, c - a)));

    // 흰 벽과 움푹한 파란 바닥의 건물
    const house = merge([
      bx(1, 0.86, 1, 0, 0.43, 0, '#FFFFFF'), bx(1.015, 0.2, 1.015, 0, 0.5, 0, '#8CCBEE'), bx(0.86, 0.02, 0.86, 0, 0.87, 0, '#7FC4EC'),
      ...[[0, 0.465, 1, 0.07], [0, -0.465, 1, 0.07], [0.465, 0, 0.07, 1], [-0.465, 0, 0.07, 1]].map(([x, z, w, d]) => bx(w, 0.14, d, x, 0.93, z, '#FFFFFF')),
    ]);
    const bl = inst(house, vc, MAP.bld.length);
    MAP.bld.forEach(([x, z, w, d, h, r], i) => this.put(bl, i, x, 0.4, z, w, h, d, r));
    const tree = merge([
      tint(new T.CylinderGeometry(0.06, 0.08, 0.4, 5).translate(0, 0.2, 0), '#5B9CC4'),
      tint(new T.IcosahedronGeometry(0.38, 1).translate(0, 0.7, 0), '#8CC6E8'),
      tint(new T.IcosahedronGeometry(0.26, 0).translate(0.2, 0.95, 0.08), '#A9D6EF'),
    ]);
    const tr = inst(tree, vc, MAP.tree.length);
    MAP.tree.forEach(([x, z, s], i) => this.put(tr, i, x, 0.4, z, s));

    // 대덕대교
    {
      const g = new T.Group();
      const m = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => {
        const a = new T.Mesh(new T.BoxGeometry(w, h, d), mat(c));
        a.position.set(x, y, z);
        a.castShadow = a.receiveShadow = true;
        g.add(a);
      };
      m(2.6, 0.3, 7, 0, 0.72, 0, '#FFFFFF');
      m(1.15, 0.04, 7, 0.62, 0.89, 0, '#D3DEE7');
      m(1.15, 0.04, 7, -0.62, 0.89, 0, '#FBD89F');
      for (const x of [-1.3, 1.3]) {
        const a = new T.Mesh(new T.TorusGeometry(2.6, 0.11, 8, 28, Math.PI), mat('#FFFFFF'));
        a.rotation.y = Math.PI / 2;
        a.scale.y = 0.62;
        a.position.set(x, 0.8, 0);
        a.castShadow = true;
        g.add(a);
      }
      for (let i = 0; i < 9; i++) m(0.16, 0.28, 0.16, -0.06, 1, -3.2 + i * 0.8, COLOR.orange);
      for (let i = 0; i < 6; i++) m(0.3, 0.22, 0.5, 0.42 + (i % 2) * 0.42, 1.02, -2.6 + i * 1.02, i % 3 ? '#FFFFFF' : '#7FC4EC');
      g.position.set(-0.1, 0, -1.2);
      g.rotation.y = 0.05;
      this.sc.add(g);
    }

    // 대여소: 흰 받침 + 유리 기둥, 기다리는 사람, 자전거
    const N = STATIONS.length;
    this.pad = inst(new T.CylinderGeometry(1, 1.08, 0.3, 24), mat('#FFFFFF'), N);
    this.col = inst(new T.CylinderGeometry(0.62, 0.62, 1, 20).translate(0, 0.5, 0), mat('#fff', { roughness: 0.2, transparent: true, opacity: 0.86 }), N);
    this.col.setColorAt(0, this.KC.ok);
    this.cap = inst(new T.CylinderGeometry(0.66, 0.66, 0.12, 20), mat('#FFFFFF', { roughness: 0.3 }), N);
    this.hit = inst(new T.CylinderGeometry(1.5, 1.5, 5, 8).translate(0, 2, 0), new T.MeshBasicMaterial({ visible: false }), N, false);
    const man = merge([tint(new T.CapsuleGeometry(0.11, 0.3, 3, 8).translate(0, 0.34, 0), COLOR.blued), tint(new T.SphereGeometry(0.1, 10, 8).translate(0, 0.7, 0), COLOR.blued)]);
    this.ppl = inst(man, vc, N * 4);
    const tube = (a: number[], b: number[], r = 0.025) => {
      const A = new T.Vector3(a[0], a[1], a[2]), B = new T.Vector3(b[0], b[1], b[2]);
      const g = new T.CylinderGeometry(r, r, A.distanceTo(B), 5);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
      const c = A.add(B).multiplyScalar(0.5);
      return tint(g.translate(c.x, c.y, c.z), COLOR.blue);
    };
    const bikeG = merge([
      tint(new T.TorusGeometry(0.2, 0.026, 6, 18).translate(-0.3, 0.22, 0), COLOR.tire),
      tint(new T.TorusGeometry(0.2, 0.026, 6, 18).translate(0.3, 0.22, 0), COLOR.tire),
      tube([-0.3, 0.22, 0], [-0.06, 0.22, 0]), tube([-0.06, 0.22, 0], [-0.14, 0.55, 0]), tube([-0.06, 0.22, 0], [0.22, 0.5, 0]),
      tube([-0.12, 0.48, 0], [0.22, 0.5, 0]), tube([0.3, 0.22, 0], [0.2, 0.64, 0]),
      bx(0.16, 0.04, 0.08, -0.15, 0.57, 0, COLOR.tire), bx(0.04, 0.03, 0.3, 0.2, 0.65, 0, COLOR.tire), bx(0.16, 0.12, 0.16, 0.34, 0.56, 0, COLOR.orange),
    ]);
    this.bikes = inst(bikeG, vc, 900);

    // 점선 경로 조각, 탈것
    this.dash = inst(new T.BoxGeometry(1, 0.14, 0.34), mat('#fff', { roughness: 0.4 }), 1600);
    this.dash.setColorAt(0, new T.Color('#fff'));
    this.dash.count = 0;
    this.truck = new T.Mesh(merge([
      bx(1.5, 0.14, 0.8, 0, 0.26, 0, '#FFFFFF'), bx(0.45, 0.62, 0.76, 0.55, 0.6, 0, COLOR.blue), bx(0.1, 0.26, 0.6, 0.76, 0.7, 0, '#D8EEFA'),
      bx(0.95, 0.34, 0.06, -0.22, 0.5, 0.37, COLOR.orange), bx(0.95, 0.34, 0.06, -0.22, 0.5, -0.37, COLOR.orange),
      ...[-0.45, 0.45].map((x) => bx(0.26, 0.26, 0.86, x, 0.14, 0, COLOR.tire)),
    ]), vc);
    this.busM = new T.Mesh(merge([
      bx(1.9, 0.72, 0.7, 0, 0.54, 0, COLOR.orange), bx(1.92, 0.24, 0.72, 0, 0.66, 0, '#FFF3DF'),
      ...[-0.6, 0.6].map((x) => bx(0.26, 0.26, 0.76, x, 0.14, 0, COLOR.tire)),
    ]), vc);
    this.rider = new T.Mesh(merge([
      bikeG.clone().scale(1.5, 1.5, 1.5),
      tint(new T.CapsuleGeometry(0.14, 0.38, 3, 8).translate(-0.12, 1.1, 0), COLOR.blued),
      tint(new T.SphereGeometry(0.14, 10, 8).translate(-0.1, 1.58, 0), COLOR.blued),
    ]), vc);
    for (const m of [this.truck, this.busM, this.rider]) {
      m.castShadow = true;
      m.visible = false;
      this.sc.add(m);
    }
    this.traffic = new TrafficLayer(this.sc, this.rider, GATE);
    this.ring = new T.Mesh(new T.TorusGeometry(1.5, 0.12, 8, 40).rotateX(Math.PI / 2), mat(COLOR.ink));
    this.ring.visible = false;
    this.sc.add(this.ring);
  }

  /* ───────── 화면 상태 반영 ───────── */
  setView(v: SceneView) {
    const tabChanged = this.view?.tab != v.tab;
    this.view = v;
    const minute = (v.traffic?.startMin ?? 0) + v.clock;
    const slot = v.traffic?.slots.slots.find(({ t }) => {
      const [h, m] = t.split(':').map(Number);
      const start = h * 60 + m;
      return start <= minute && minute < start + 15;
    });
    this.traffic.set(v.traffic?.net ?? null, slot ?? null, v.trips, v.clock, v.showTraffic);
    this.decorativeRoads.visible = !this.traffic.active;
    this.kick();
    if (tabChanged) this.lastK = 0;
    if (v.tab == 1) {
      this.movers = [];
      this.busM.visible = this.rider.visible = false;
      this.drawStations();
      this.jobPaths();
      this.drawTruck();
      this.ringAt();
    } else {
      this.routePaths();
      this.truck.visible = this.ring.visible = false;
      this.drawStations();
      this.drawPaths();
    }
    this.setTags();
  }

  private kick = () => {
    this.dirty = 3;
  };

  private drawStations() {
    const v = this.view;
    if (!v) return;
    const { K, ctl, cam } = this;
    let p = 0, b = 0;
    const t = ctl.target, close = cam.position.distanceTo(t) < 120;
    const nearest = close ? [...STATIONS].sort((a, c) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(c.x - t.x, c.z - t.z)).slice(0, 90) : [];
    for (const s of STATIONS) {
      const k = v.status(s.i), n = Math.max(0, v.value(s.i)), on = v.visible(s.i), z = on ? K : K * 0.35, h = 0.18 + n * 0.2;
      this.put(this.pad, s.i, s.x, 0.55, s.z, z);
      this.put(this.col, s.i, s.x, 0.4 + 0.28 * z, s.z, z, h * z, z);
      this.put(this.cap, s.i, s.x, 0.4 + (0.3 + h) * z, s.z, z);
      this.put(this.hit, s.i, s.x, 0.4, s.z, z * 1.1);
      this.col.setColorAt(s.i, this.KC[k]);
      const u = k == 'short' && on ? Math.min(4, Math.ceil(v.unmet(s.i) / 1.5)) : 0;
      for (let i = 0; i < u; i++) {
        const a = 2.2 + i * 0.55;
        this.put(this.ppl, p++, s.x + Math.cos(a) * 1.55 * z, 0.4, s.z + Math.sin(a) * 1.55 * z, z * 1.15);
      }
    }
    for (const s of nearest) {
      const n = Math.min(10, Math.floor(v.value(s.i) + 0.3));
      for (let i = 0; i < n && b < 900; i++) {
        const a = -1.2 + i * 0.36;
        this.put(this.bikes, b++, s.x + Math.cos(a) * 1.62 * K, 0.4, s.z + Math.sin(a) * 1.62 * K, K * 0.95, K * 0.95, K * 0.95, -a);
      }
    }
    this.ppl.count = p;
    this.bikes.count = b;
    for (const m of [this.pad, this.col, this.cap, this.hit, this.ppl, this.bikes]) m.instanceMatrix.needsUpdate = true;
    this.col.instanceColor!.needsUpdate = true;
    this.hit.computeBoundingSphere();
    this.shade = true;
    this.kick();
  }

  private drawPaths() {
    let n = 0;
    const O = this.O, w = this.view?.tab == 1 ? this.K * 0.8 : 0.8, X = new T.Vector3(1, 0, 0);
    for (const p of this.paths) {
      const len = [0];
      for (let i = 1; i < p.pts.length; i++) len.push(len[i - 1] + p.pts[i].distanceTo(p.pts[i - 1]));
      const L = len[len.length - 1], st = (p.dot ? 0.9 : 1.9) * w, col = new T.Color(p.c);
      let k = 1;
      for (let d = st / 2; d < L && n < 1600; d += st) {
        while (k < len.length - 1 && len[k] < d) k++;
        const a = p.pts[k - 1], b = p.pts[k], f = (d - len[k - 1]) / (len[k] - len[k - 1] || 1);
        O.position.lerpVectors(a, b, f);
        O.quaternion.setFromUnitVectors(X, b.clone().sub(a).normalize());
        O.scale.set((p.dot ? 0.35 : 1.15) * w, w, w * (p.dot ? 1 : 1.25));
        O.updateMatrix();
        this.dash.setMatrixAt(n, O.matrix);
        this.dash.setColorAt(n++, col);
      }
    }
    this.dash.count = n;
    this.dash.instanceMatrix.needsUpdate = true;
    this.dash.instanceColor!.needsUpdate = true;
    this.shade = true;
    this.kick();
  }

  private arc(a: XZ, b: XZ) {
    const h = Math.min(16, 2.5 + Math.hypot(a.x - b.x, a.z - b.z) * 0.22);
    return Array.from({ length: 25 }, (_, i) => {
      const t = i / 24;
      return V(a.x + (b.x - a.x) * t, 1.6 * this.K + h * 4 * t * (1 - t), a.z + (b.z - a.z) * t);
    });
  }

  /** 탭 1: 트럭 이동(회색 점선)과 자전거 옮기기(주황 호) */
  private jobPaths() {
    const v = this.view!;
    this.paths = [];
    let p: XZ = v.depot;
    for (const j of v.jobs) {
      const b = STATIONS[j.b];
      if (j.a != null) {
        const a = STATIONS[j.a];
        this.paths.push({ dot: true, c: '#7C8B99', pts: [V(p.x, 0.9, p.z), V(a.x, 0.9, a.z)] });
        this.paths.push({ c: COLOR.orange, pts: this.arc(a, b) });
      } else this.paths.push({ c: COLOR.orange, pts: this.arc(p, b) });
      p = b;
    }
    this.drawPaths();
  }

  private drawTruck() {
    const v = this.view!;
    this.truck.visible = v.tab == 1;
    this.truck.position.set(v.truck.x, 0.4, v.truck.z);
    this.truck.rotation.y = v.truck.r || 0;
    this.truck.scale.setScalar(this.K * 1.5);
    this.shade = true;
    this.kick();
  }

  private ringAt() {
    const v = this.view!;
    const i = v.source ?? v.selected;
    this.ring.visible = v.tab == 1 && i != null;
    if (i != null && this.ring.visible) {
      this.ring.position.set(STATIONS[i].x, 0.75, STATIONS[i].z);
      this.ring.scale.setScalar(this.K);
    }
  }

  /** 탭 2: 걷기(점선), 버스(주황), 타슈(파랑) 경로와 움직이는 버스·자전거 */
  private routePaths() {
    const r = this.view!.route;
    this.paths = [];
    this.movers = [];
    this.busM.visible = this.rider.visible = false;
    if (!r) return;
    for (const l of r.legs) {
      if (l.k == 'wait') continue;
      let p: XZ[] = [l.a, l.b];
      if (l.k == 'bus') {
        p = [];
        for (let k = l.i; k <= l.j; k++) {
          p.push({ x: l.l.s[k][1], z: l.l.s[k][2] });
          if (k < l.j && l.l.seg[k].x) p.push(...(l.l.s[k][2] > 0 ? GATE : [...GATE].reverse()));
        }
      } else if (l.a.z > 0 != l.b.z > 0 && Math.abs(l.a.x) < 40) p = [l.a, ...(l.a.z > 0 ? GATE : [...GATE].reverse()), l.b];
      const y = l.k == 'bus' ? 1.15 : 1.05;
      const pts = p.map((q) => V(q.x, Math.abs(q.z + 1.2) < 3.8 && Math.abs(q.x) < 2 ? 1.15 : y - 0.25, q.z));
      this.paths.push({ dot: l.k == 'walk', c: { walk: '#8595A3', bus: COLOR.orange, bike: COLOR.blue }[l.k], pts });
      if (l.k != 'walk') {
        const len = [0];
        for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
        const ob = l.k == 'bus' ? this.busM : this.rider;
        ob.visible = true;
        ob.scale.setScalar(1.15);
        ob.position.copy(pts[Math.floor(pts.length / 2)]);
        this.movers.push({ o: ob, pts, len });
      }
    }
  }

  /* ───────── 라벨 ───────── */
  private setTags() {
    const v = this.view!;
    const a: Tag[] = [];
    if (v.tab == 1) {
      for (const d of MAP.dong) {
        const r = d.i.reduce((m, q) => (q.length > m.length ? q : m), [] as number[][]);
        const ss = STATIONS.filter((s) => s.area == d.n);
        const c: XZ[] = ss.length ? ss : r.map((q) => ({ x: q[0], z: q[1] }));
        a.push({ c: 'd', t: d.n + (d.n == '만년동' ? ' (연결 구역)' : ''), x: c.reduce((n, s) => n + s.x, 0) / c.length, z: c.reduce((n, s) => n + s.z, 0) / c.length, y: 0.5, lo: 1 });
      }
      a.push({ c: 'br t', t: '대덕대교', x: -0.1, z: -1.2, y: 3, lo: 1 });
      const m = new Set<number>();
      for (const j of v.jobs) {
        if (j.a != null) m.add(j.a);
        m.add(j.b);
      }
      if (v.selected != null) m.add(v.selected);
      if (v.source != null) m.add(v.source);
      for (const i of m) a.push({ c: 't ' + (i == v.selected || i == v.source ? 'sel' : v.status(i)), i, x: STATIONS[i].x, z: STATIONS[i].z });
    } else {
      a.push({ c: 'br t', t: '대덕대교 왕복 10→5차로', x: -0.1, z: -1.2, y: 3.2 });
      if (v.route && v.origin && v.dest) {
        a.push({ c: 'pl t', t: '출발 ' + v.origin.n, ...v.origin, y: 1.5 }, { c: 'pl t', t: '도착 ' + v.dest.n, ...v.dest, y: 1.5 });
        for (const l of v.route.legs) {
          if (l.k == 'bus') a.push({ c: 't bs', t: l.l.no + '번 승차 ' + l.a.n, x: l.a.x, z: l.a.z, y: 1 }, { c: 't bs', t: '하차 ' + l.b.n, x: l.b.x, z: l.b.z, y: 1 });
          if (l.k == 'bike') a.push({ c: 't over', i: l.a.i, x: l.a.x, z: l.a.z }, { c: 't over', i: l.b.i, x: l.b.x, z: l.b.z });
        }
      }
    }
    this.tags = a;
    this.lb.innerHTML = a.map((t) => `<div class="${t.c}">${t.i != null ? '' : esc(t.t!)}</div>`).join('');
    this.tags.forEach((t, k) => {
      if (t.i != null) this.lb.children[k].textContent = `${STATIONS[t.i].name} ${Math.round(v.value(t.i))}대`;
    });
    this.kick();
  }

  private placeTags() {
    const { stage, cam, tags, lb, q, view } = this;
    const w = stage.clientWidth, h = stage.clientHeight, box: number[][] = [];
    const ord = tags.map((_, k) => k).sort((a, b) => (tags[a].lo || 0) - (tags[b].lo || 0));
    for (const k of ord) {
      const t = tags[k], e = lb.children[k] as HTMLElement;
      if (!e) continue;
      const y = t.i != null ? 0.6 + (0.9 + view!.value(t.i) * 0.2) * this.K : t.y!;
      q.set(t.x, y, t.z).project(cam);
      const x = ((q.x + 1) / 2) * w, yy = ((1 - q.y) / 2) * h - (t.c == 'd' ? 8 : 30), W = e.offsetWidth / 2 + 3;
      const r = [x - W, yy, x + W, yy + 26];
      let hid = q.z > 1 || x < -50 || x > w + 50 || yy < 0 || yy > h;
      if (!hid)
        for (let n = 0; n < 4 && box.some((b) => r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1]); n++) {
          if (t.lo) {
            hid = true;
            break;
          }
          r[1] -= 27;
          r[3] -= 27;
        }
      e.style.visibility = hid ? 'hidden' : 'visible';
      if (!hid) {
        box.push(r);
        e.style.transform = `translate(${(x - W + 3).toFixed(1)}px,${r[1].toFixed(1)}px)`;
      }
    }
  }

  /* ───────── 카메라 ───────── */
  go(x: number, z: number, d: number, polar = 0.72, az = -0.5) {
    const to = { t: V(x, 0, z), p: V(x + Math.sin(az) * Math.sin(polar) * d, Math.cos(polar) * d, z + Math.cos(az) * Math.sin(polar) * d) };
    if (this.calm) {
      this.ctl.target.copy(to.t);
      this.cam.position.copy(to.p);
      this.ctl.update();
      this.kick();
      return;
    }
    this.fly = { ...to, t0: this.ctl.target.clone(), p0: this.cam.position.clone(), s: performance.now() };
  }

  /** 탭에 맞는 기본 시점 */
  home() {
    const narrow = innerWidth < 1100;
    if (this.view?.tab == 2) this.go(1, 5, narrow ? 92 : 86, 0.78, -0.7);
    else this.go(-27, 9, narrow ? 175 : 150);
  }

  /** 전체 보기 */
  overview() {
    if (this.view?.tab == 1) this.go(-95, -30, 560, 0.5, 0);
    else this.home();
  }

  focusStation(i: number) {
    this.go(STATIONS[i].x, STATIONS[i].z, 90);
  }

  /** 동 하나를 화면에 맞춤. 대여소가 없으면 기본 시점 */
  focusArea(area: string) {
    const s = STATIONS.filter((v) => v.area == area);
    if (!s.length) return this.home();
    const x = s.map((v) => v.x), z = s.map((v) => v.z);
    const a = Math.min(...x), b = Math.max(...x), c = Math.min(...z), d = Math.max(...z);
    this.go((a + b) / 2, (c + d) / 2, Math.max(60, Math.max(b - a, d - c) * 2.3));
  }

  zoom(f: number) {
    const d = this.cam.position.clone().sub(this.ctl.target);
    const l = Math.max(26, Math.min(600, d.length() * f));
    this.cam.position.copy(this.ctl.target).add(d.setLength(l));
    this.ctl.update();
    this.kick();
  }

  /* ───────── 반복 그리기 ───────── */
  private size = () => {
    const { stage, R, cam } = this;
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    R.setSize(w, h);
    cam.aspect = w / h;
    if (innerWidth > 1099) cam.setViewOffset(w, h, 15, h * 0.05, w, h);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
    this.kick();
  };

  private frame = (ts: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const { fly, ctl, cam } = this;
    if (fly) {
      const f = Math.min(1, (ts - fly.s) / 900), e = f < 0.5 ? 4 * f * f * f : 1 - (-2 * f + 2) ** 3 / 2;
      ctl.target.lerpVectors(fly.t0, fly.t, e);
      cam.position.lerpVectors(fly.p0, fly.p, e);
      if (f == 1) this.fly = null;
      this.kick();
    }
    ctl.update();
    this.animateMovers(ts);
    if (this.calm && this.dirty <= 0) return;
    const mapMoving = this.traffic.draw(ts, this.K > 1.6, this.calm);
    if (this.dirty <= 0 && !mapMoving) return;
    this.dirty--;
    this.draw();
  };

  private animateMovers(ts: number) {
    if (this.view?.tab != 2 || this.calm || !this.movers.length) return;
    const T0 = (ts / 7000) % 1;
    for (const m of this.movers) {
      const L = m.len[m.len.length - 1], d = T0 * L;
      let k = 1;
      while (k < m.len.length - 1 && m.len[k] < d) k++;
      const a = m.pts[k - 1], b = m.pts[k];
      m.o.position.lerpVectors(a, b, (d - m.len[k - 1]) / (m.len[k] - m.len[k - 1] || 1));
      m.o.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    }
    this.shade = true;
    this.kick();
  }

  private draw() {
    const { cam, ctl, sc, sun, R } = this;
    const d = cam.position.distanceTo(ctl.target);
    this.K = Math.max(0.62, Math.min(3.2, d / 135));
    const fog = sc.fog as T.Fog;
    fog.near = d * 1.5;
    fog.far = d * 4;
    if (this.view?.tab == 2) this.K = Math.min(this.K, 0.8);
    const mv = this.lastT.distanceTo(ctl.target) > d * 0.15;
    if (this.view && (Math.abs(this.K - this.lastK) > 0.03 || (mv && d < 120))) {
      this.lastK = this.K;
      this.drawStations();
      if (this.view.tab == 1) {
        this.jobPaths();
        this.drawTruck();
      }
      this.ringAt();
    }
    if (mv || this.shade) {
      if (mv) this.lastT.copy(ctl.target);
      const r = Math.max(45, Math.min(330, d * 0.75)), c = sun.shadow.camera;
      c.left = c.bottom = -r;
      c.right = c.top = r;
      c.near = 1;
      c.far = 900;
      c.updateProjectionMatrix();
      sun.target.position.copy(ctl.target);
      sun.position.copy(ctl.target).add(V(-0.55, 1, 0.38).multiplyScalar(330));
      R.shadowMap.needsUpdate = true;
      this.shade = false;
    }
    if (this.view) this.placeTags();
    R.render(sc, cam);
  }

  /* ───────── 대여소 누르기 ───────── */
  private onDown = (e: PointerEvent) => {
    this.down = [e.clientX, e.clientY];
    this.fly = null;
  };

  private onUp = (e: PointerEvent) => {
    const dn = this.down;
    if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 6 || this.view?.tab != 1) return;
    const b = this.R.domElement.getBoundingClientRect();
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), this.cam);
    const m = this.hit.material as T.MeshBasicMaterial;
    m.visible = true;
    const h = ray.intersectObject(this.hit)[0];
    m.visible = false;
    if (h && h.instanceId != null) this.onPick(h.instanceId);
  };
}
