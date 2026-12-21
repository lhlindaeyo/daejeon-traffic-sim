// 🎨 이동 조건: 방향, 출발, 도착, 출발 시각, 계산 기준
import { Panel } from '../ui/Panel';
import { Segmented } from '../ui/Segmented';
import type { Place, TripSettings } from '../../types/tashu';
import './bridge.css';

interface Props {
  trip: TripSettings;
  vbSource: 'sim' | 'default' | 'user';
  origins: Place[];
  dests: Place[];
  clock: (m: number) => string;
  onDir: (d: 0 | 1) => void;
  onChange: (p: Partial<TripSettings>) => void;
}

const DEPS = [0, 10, 20, 30, 40, 50, 60];

export function TripConditions({ trip, vbSource, origins, dests, clock, onDir, onChange }: Props) {
  return (
    <Panel className="trip">
      <h2>이동 조건</h2>
      <label className="l" style={{ marginTop: 10 }}>방향</label>
      <Segmented value={trip.dir} onChange={onDir} options={[{ label: '둔산→연구단지', value: 0 }, { label: '반대', value: 1 }]} />
      <label className="l" htmlFor="po" style={{ marginTop: 10 }}>출발</label>
      <select className="f" id="po" value={trip.po} onChange={(e) => onChange({ po: +e.target.value })}>
        {origins.map((p, i) => <option key={p.n} value={i}>{p.n}</option>)}
      </select>
      <label className="l" htmlFor="pd" style={{ marginTop: 10 }}>도착</label>
      <select className="f" id="pd" value={trip.pd} onChange={(e) => onChange({ pd: +e.target.value })}>
        {dests.map((p, i) => <option key={p.n} value={i}>{p.n}</option>)}
      </select>
      <label className="l" htmlFor="dep" style={{ marginTop: 10 }}>출발 시각</label>
      <select className="f" id="dep" value={trip.dep} onChange={(e) => onChange({ dep: +e.target.value })}>
        {DEPS.map((t) => <option key={t} value={t}>{clock(t)}</option>)}
      </select>
      <details style={{ marginTop: 12 }}>
        <summary>계산 기준</summary>
        <label className="l" htmlFor="vb" style={{ marginTop: 8 }}>다리 구간 버스 속도 <b>시속 {trip.vb}km</b>{vbSource === 'sim' && <small> 시뮬레이션(데모)</small>}</label>
        <input type="range" id="vb" min={6} max={30} step={0.5} value={trip.vb} style={{ width: '100%', accentColor: 'var(--orange)' }} onChange={(e) => onChange({ vb: +e.target.value })} />
        <p className="s" style={{ margin: '6px 0 0' }}>
          통제 후 퇴근길 측정값(약 10km/h)을 버스에도 적용한 가정이에요. 버스 대기는 배차 간격의 절반, 자전거는 시속 12km, 걷기는 시속 4.5km로 계산해요. 다리 위 자전거 통행 여건은 현장 확인이 필요해요.
        </p>
      </details>
    </Panel>
  );
}
