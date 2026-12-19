// 🎨 고른 경로의 단계: 걷기, 기다리기, 버스, 타슈
import { Panel } from '../ui/Panel';
import { visibleLegs } from '../../features/simulation/bridge';
import type { Leg, Place, Route, Station } from '../../types/tashu';
import './bridge.css';

const TITLES = ['버스만', '재배치 전 경로', '재배치 후 경로'];
const nameOf = (p: Place | Station) => ('n' in p ? p.n : p.name);

function Step({ l }: { l: Leg }) {
  switch (l.k) {
    case 'walk':
      return <div><b>{nameOf(l.b)}</b>까지 걷기</div>;
    case 'wait':
      return <div><b>{l.l.no}번</b> 기다리기<br /><small>배차 {l.l.H}분</small></div>;
    case 'bus':
      return <div><b>{l.l.no}번</b> 버스<br /><small>{l.a.n} → {l.b.n}</small></div>;
    case 'bike':
      return <div><b>타슈</b> 타기<br /><small>{l.a.name} → {l.b.name}</small></div>;
  }
}

export function RouteSteps({ route, card }: { route: Route | null; card: number }) {
  return (
    <Panel className="route-steps">
      <h2>{TITLES[card]}</h2>
      <ol>
        {route && visibleLegs(route).map((l, i) => (
          <li key={i}>
            <i className={l.k}>{Math.max(1, Math.round(l.t))}분</i>
            <Step l={l} />
          </li>
        ))}
      </ol>
    </Panel>
  );
}
