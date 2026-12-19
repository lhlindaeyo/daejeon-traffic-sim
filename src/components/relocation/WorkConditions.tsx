// 🎨 작업 조건: 트럭 위치, 최대 적재, 이미 실은 자전거
import { Panel } from '../ui/Panel';
import { Stepper } from '../ui/Stepper';
import './relocation.css';

interface Props {
  depots: string[];
  from: number;
  onFrom: (i: number) => void;
  cap: number;
  onCap: (d: number) => void;
  onboard: number;
  onOnboard: (d: number) => void;
}

export function WorkConditions({ depots, from, onFrom, cap, onCap, onboard, onOnboard }: Props) {
  return (
    <Panel>
      <h2>작업 조건</h2>
      <label className="l" htmlFor="from" style={{ marginTop: 10 }}>트럭 현재 위치</label>
      <select className="f" id="from" value={from} onChange={(e) => onFrom(+e.target.value)}>
        {depots.map((d, i) => <option key={d} value={i}>{d}</option>)}
      </select>
      <div className="row" style={{ marginTop: 10, justifyContent: 'space-between' }}>
        <div>
          <label className="l">최대 적재</label>
          <Stepper label="최대 적재" value={cap} onStep={onCap} />
        </div>
        <div>
          <label className="l">이미 실은 자전거</label>
          <Stepper label="실은 자전거" value={onboard} onStep={onOnboard} />
        </div>
      </div>
    </Panel>
  );
}
