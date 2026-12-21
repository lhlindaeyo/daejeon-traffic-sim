import * as T from 'three';
import { STATIONS } from '../simulation/stations';
import type { TashuTrip, TrafficNet, TrafficSlots, XZ } from '../../types/tashu';

export const TRAFFIC_COLORS = ['#CDEFDC', '#FFF1B8', '#FFD3B5', '#F6B8C8'];
const COLORS = TRAFFIC_COLORS.map((c) => new T.Color(c));
const CAR_LIMIT = 3000;
const RIDER_LIMIT = 400;
const stationById = new Map(STATIONS.map((s) => [s.id, s]));
type Slot = TrafficSlots['slots'][number];

function polyline(points: XZ[]) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z));
  }
  return { points, lengths, total: lengths[lengths.length - 1] };
}
type Line = ReturnType<typeof polyline>;

function locate(object: T.Object3D, line: Line, fraction: number, height: number) {
  const dist = line.total * fraction;
  let i = 1;
  while (i < line.points.length - 1 && dist > line.lengths[i]) i++;
  const a = line.points[i - 1], b = line.points[i];
  const mix = (dist - line.lengths[i - 1]) / (line.lengths[i] - line.lengths[i - 1] || 1);
  object.position.set(a.x + (b.x - a.x) * mix, height, a.z + (b.z - a.z) * mix);
  object.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
}

export class TrafficLayer {
  private road = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({
    side: T.DoubleSide, vertexColors: true, toneMapped: false,
  }));
  private cars = new T.InstancedMesh(new T.BoxGeometry(.5, .19, .25),
    new T.MeshBasicMaterial({ color: '#ffffff' }), CAR_LIMIT);
  private riders: T.InstancedMesh;
  private vehiclePaths: { line: Line; ratio: number; phase: number }[] = [];
  private rides: { trip: TashuTrip; line: Line }[] = [];
  private trips: TashuTrip[] | null = null;
  private paths: Line[] = [];
  private offsets: number[] = [];
  private net: TrafficNet | null = null;
  private slot: Slot | null = null;
  private clock = 0;
  private previous = 0;
  private changedAt = 0;
  private enabled = false;
  private object = new T.Object3D();

  constructor(scene: T.Scene, rider: T.Mesh, private gate: XZ[]) {
    this.riders = new T.InstancedMesh(rider.geometry.clone(), rider.material, RIDER_LIMIT);
    this.cars.count = this.riders.count = 0;
    this.cars.frustumCulled = this.riders.frustumCulled = false;
    this.cars.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.riders.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.road.visible = false;
    scene.add(this.road, this.cars, this.riders);
  }

  get active() { return this.road.visible; }

  private build(net: TrafficNet) {
    const positions: number[] = [], indices: number[] = [];
    this.paths = [];
    this.offsets = [];
    for (const edge of net.edges) {
      const width = .25 + .12 * edge.lanes;
      const points: XZ[] = [];
      this.offsets.push(positions.length / 3);
      edge.pts.forEach(([x, z], i) => {
        const a = edge.pts[Math.max(0, i - 1)], b = edge.pts[Math.min(edge.pts.length - 1, i + 1)];
        const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const dx = -(b[1] - a[1]) / length, dz = (b[0] - a[0]) / length;
        points.push({ x: x + dx * .15, z: z + dz * .15 });
        const k = positions.length / 3;
        positions.push(x + dx * (.15 + width / 2), .48, z + dz * (.15 + width / 2),
                       x + dx * (.15 - width / 2), .48, z + dz * (.15 - width / 2));
        if (i > 0) indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
      });
      this.paths.push(polyline(points));
    }
    this.offsets.push(positions.length / 3);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(positions.length), 3).setUsage(T.DynamicDrawUsage));
    geometry.setIndex(indices);
    this.road.geometry.dispose();
    this.road.geometry = geometry;
  }

  private colorAndCars(slot: Slot) {
    const attribute = this.road.geometry.getAttribute('color');
    const weights: number[] = [];
    let total = 0;
    this.net!.edges.forEach((edge, i) => {
      const color = COLORS[slot.lv[i]] ?? COLORS[0];
      for (let j = this.offsets[i]; j < this.offsets[i + 1]; j++) attribute.setXYZ(j, color.r, color.g, color.b);
      const speed = slot.v[i];
      total += (slot.q[i] ?? 0) * (edge.len_m / 1000) / Math.max(1, speed ?? edge.vfree_kmh);
      weights.push(total);
    });
    attribute.needsUpdate = true;
    const count = Math.min(CAR_LIMIT, Math.round(total));
    this.vehiclePaths = [];
    for (let i = 0, edge = 0; i < count; i++) {
      const target = (i + .5) * total / count;
      while (weights[edge] < target) edge++;
      const v = this.net!.edges[edge].vfree_kmh;
      this.vehiclePaths.push({ line: this.paths[edge], ratio: Math.min(1.25, Math.max(.03, (slot.v[edge] ?? v) / (v || 1))),
                               phase: (i * .61803398875) % 1 });
    }
  }

  set(net: TrafficNet | null, slot: Slot | null, trips: TashuTrip[], clock: number, enabled: boolean) {
    if (clock !== this.clock) {
      this.previous = clock === this.clock + 1 ? this.clock : clock;
      this.clock = clock;
      this.changedAt = performance.now();
    }
    this.enabled = enabled;
    if (net && net !== this.net) {
      this.build(net);
      this.net = net;
      this.slot = null;
    }
    if (slot && slot !== this.slot && net) this.colorAndCars(slot);
    this.slot = slot;
    this.road.visible = Boolean(net && slot && enabled);
    if (trips !== this.trips) {
      this.trips = trips;
      this.rides = trips.flatMap((trip) => {
        const a = stationById.get(trip.a), b = stationById.get(trip.b);
        if (!a || !b) return [];
        const crosses = (a.z > 0) !== (b.z > 0);
        const crossing = a.z > 0 ? this.gate : [...this.gate].reverse();
        return [{ trip, line: polyline(crosses ? [a, ...crossing, b] : [a, b]) }];
      });
    }
  }

  draw(ts: number, far: boolean, calm: boolean) {
    const step = far ? 3 : 1;
    const object = this.object;
    let count = 0;
    if (this.active) {
      object.scale.setScalar(1);
      for (let i = 0; i < this.vehiclePaths.length; i += step) {
        const { line, ratio, phase } = this.vehiclePaths[i];
        const offset = calm ? 0 : ts / 1000 * ratio * 1.3 / Math.max(1, line.total);
        locate(object, line, (phase + offset) % 1, .62);
        object.updateMatrix();
        this.cars.setMatrixAt(count++, object.matrix);
      }
    }
    this.cars.count = count;
    this.cars.instanceMatrix.needsUpdate = count > 0;
    count = 0;
    const clock = calm ? this.clock : T.MathUtils.lerp(this.previous, this.clock, Math.min(1, Math.max(0, (ts - this.changedAt) / 110)));
    if (this.enabled) {
      object.scale.setScalar(.48);
      for (const { trip, line } of this.rides) {
        if (count >= RIDER_LIMIT) break;
        if (clock < trip.t0 || clock >= trip.t1) continue;
        const fraction = calm ? .5 : (clock - trip.t0) / (trip.t1 - trip.t0);
        locate(object, line, fraction, .54 + .65 * Math.sin(Math.PI * fraction));
        object.updateMatrix();
        this.riders.setMatrixAt(count++, object.matrix);
      }
    }
    this.riders.count = count;
    this.riders.instanceMatrix.needsUpdate = count > 0;
    return !calm && (this.cars.count > 0 || (count > 0 && ts - this.changedAt < 110));
  }
}
