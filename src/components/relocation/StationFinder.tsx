// 🎨 대여소 찾기: 과집/부족 필터, 동 선택, 급한 순 목록
import { Panel } from '../ui/Panel';
import type { Station, StationInfo } from '../../types/tashu';
import type { Filter } from '../../hooks/useTashuSim';
import './relocation.css';

const LIMIT = 40;

interface Props {
  filter: Filter;
  onFilter: (f: Filter) => void;
  counts: { all: number; over: number; short: number };
  dongs: string[];
  dong: string;
  onDong: (d: string) => void;
  rows: Station[];
  info: StationInfo[];
  stock: (i: number) => number;
  selected: number | null;
  onPick: (i: number) => void;
}

export const deltaText = (v: StationInfo) => (v.k == 'short' ? `${v.need}대 부족` : v.k == 'over' ? `${v.mv}대 여유` : '적정');

export function StationFinder({ filter, onFilter, counts, dongs, dong, onDong, rows, info, stock, selected, onPick }: Props) {
  const filters: [Filter, string, number][] = [['all', '전체', counts.all], ['over', '과집', counts.over], ['short', '부족', counts.short]];
  return (
    <Panel className="finder">
      <h2>대여소 찾기</h2>
      <div className="finder-filter">
        {filters.map(([k, t, c]) => (
          <button key={k} className={k} aria-pressed={filter == k} onClick={() => onFilter(k)}>
            {t}<b>{c}</b>
          </button>
        ))}
      </div>
      <select className="f" aria-label="동 선택" value={dong} onChange={(e) => onDong(e.target.value)}>
        <option value="">유성구 전체와 만년동</option>
        {dongs.map((d) => <option key={d}>{d}</option>)}
      </select>
      <div className="finder-list">
        {rows.slice(0, LIMIT).map((s) => {
          const v = info[s.i];
          return (
            <button key={s.i} className={`${v.k}${s.i == selected ? ' on' : ''}`} onClick={() => onPick(s.i)}>
              <i>{stock(s.i)}</i>
              <div>
                <span>{s.name}</span>
                <small>{s.dong}</small>
              </div>
              <em className={`c ${v.k}`}>{deltaText(v)}</em>
            </button>
          );
        })}
        {rows.length > LIMIT && <p className="s" style={{ padding: 8 }}>급한 순 40곳만 보여요. 동을 고르면 나머지도 볼 수 있어요.</p>}
        <p className="s" style={{ padding: '0 8px 8px', margin: '8px 0 0' }}>행정동 경계: 통계청 SGIS, vuski/admdongkor (CC BY 4.0). 건물과 나무는 장식이에요.</p>
      </div>
    </Panel>
  );
}
