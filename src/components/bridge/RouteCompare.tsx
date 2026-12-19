// 🎨 버스만 / 버스+타슈 재배치 전 / 후 시간 비교 카드
import { Panel } from '../ui/Panel';
import { visibleLegs } from '../../features/simulation/bridge';
import { LEG_LABEL } from '../../utils/format';
import type { Route } from '../../types/tashu';
import './bridge.css';

const NAMES = ['버스만', '버스+타슈, 재배치 전', '버스+타슈, 재배치 후'];

interface Props {
  routes: (Route | null)[];
  active: number;
  ran: boolean;
  dep: number;
  clock: (m: number) => string;
  onChoose: (k: 0 | 1 | 2) => void;
}

const mm = (r: Route) => Math.round(r.t);
const bikeFrom = (r: Route | null) => {
  const l = r?.legs.find((v) => v.k == 'bike');
  return l && l.k == 'bike' ? l.a.name : '';
};

/** 맨 위 한 줄 설명 */
function whyText(routes: (Route | null)[], ran: boolean) {
  const [bus, A, B] = routes;
  if (!ran) return '재배치를 실행하면 시간이 얼마나 줄어드는지 비교할 수 있어요.';
  const g = A && B ? mm(A) - mm(B) : 0, X = B || A, sv = X && bus ? mm(bus) - mm(X) : 0;
  if (B && !A) return `재배치로 ${bikeFrom(B)}에 자전거가 생겨 타슈를 이을 수 있어요.`;
  if (g > 0) return `재배치로 ${bikeFrom(B)}에 자전거가 생겨 ${g}분 줄었어요.`;
  if (B && sv > 0) return `버스만 탈 때보다 ${sv}분 빨라요. 재배치 전후 차이는 없어요.`;
  return '이 구간은 버스만 타는 편이 나아요.';
}

export function RouteCompare({ routes, active, ran, dep, clock, onChoose }: Props) {
  const ok = routes.filter((r): r is Route => !!r);
  const mn = Math.min(...ok.map(mm)), mx = Math.max(...ok.map((r) => r.t));
  const win = routes[2] && mm(routes[2]) == mn ? 2 : routes[1] && mm(routes[1]) == mn ? 1 : 0;
  return (
    <Panel>
      <p className="why">{whyText(routes, ran)}</p>
      <div className="cards">
        {NAMES.map((n, k) => {
          const r = routes[k];
          const key = k as 0 | 1 | 2;
          if (!r) {
            const needRun = k == 2 && !ran;
            return (
              <button key={k} onClick={() => onChoose(key)}>
                <small>{n}</small>
                <b style={{ fontSize: 20, margin: '6px 0' }}>{needRun ? '결과를 계산하세요' : '연결할 경로가 없어요'}</b>
                <small>{needRun ? '누르면 재배치 작업 목록을 반영해요' : '빌릴 자전거나 직통 버스가 없어요'}</small>
              </button>
            );
          }
          return (
            <button key={k} aria-pressed={active == k} className={k == win ? 'win' : ''} onClick={() => onChoose(key)}>
              <small>{n}</small>
              <b>{mm(r)}분</b>
              <small>{clock(dep + mm(r))} 도착</small>
              <div className="bar" style={{ width: `${(r.t / mx) * 100}%` }}>
                {visibleLegs(r).map((l, i) => (
                  <i key={i} className={l.k} style={{ flex: l.t }} title={`${LEG_LABEL[l.k]} ${Math.round(l.t)}분`}>
                    {l.t / mx > 0.1 ? Math.round(l.t) : ''}
                  </i>
                ))}
              </div>
            </button>
          );
        })}
      </div>
      <div className="key">
        <span><i className="walk" />걷기</span>
        <span><i className="wait" />버스 대기</span>
        <span><i className="bus" />버스</span>
        <span><i className="bike" />타슈</span>
        <span className="sp">행정동 경계: 통계청 SGIS, vuski/admdongkor (CC BY 4.0) · 건물과 나무는 장식</span>
      </div>
    </Panel>
  );
}
