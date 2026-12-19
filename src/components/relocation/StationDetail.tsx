// 🎨 선택한 대여소: 지금과 1시간 후, 그래프, 싣기/가져오기 버튼
import { Button } from '../ui/Button';
import { Chip } from '../ui/Chip';
import { Panel } from '../ui/Panel';
import { KIND_LABEL } from '../../utils/format';
import type { Station, StationBase, StationInfo } from '../../types/tashu';
import './relocation.css';

export interface StationDetailData {
  station: Station;
  info: StationInfo;
  base: StationBase;
  /** 재배치 전 1시간 자전거 수 */
  before: Float32Array;
  /** 재배치 후 (실행했을 때만) */
  after: Float32Array | null;
  in60: number;
  lost60: number;
  /** 여기서 싣는 중인지 */
  loading: boolean;
  /** 가져올 곳 추천을 보여 줄지 */
  canPickFrom: boolean;
  /** 트럭에 실린 자전거로 채울 수 있는 대수 */
  truckBikes: number;
  near: { s: Station; d: number; q: number }[];
}

interface Props {
  data: StationDetailData | null;
  clock: (m: number) => string;
  onStartLoad: () => void;
  /** a가 null이면 트럭에 실은 자전거 */
  onBringFrom: (a: number | null) => void;
}

function Sparkline({ before, after, warn }: { before: Float32Array; after: Float32Array | null; warn: boolean }) {
  const main = after ?? before;
  const mx = Math.max(6, ...before, ...main);
  const pts = (r: Float32Array) => [...r].map((n, t) => `${t * 5},${60 - (n / mx) * 52}`).join(' ');
  return (
    <svg viewBox="0 0 300 64" preserveAspectRatio="none" role="img" aria-label="1시간 자전거 수 예상">
      <line x1="0" x2="300" y1="60" y2="60" stroke="#C9D6E0" />
      {after && <polyline points={pts(before)} fill="none" stroke="#AEBBC7" strokeWidth="2" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />}
      <polyline points={pts(main)} fill="none" stroke={warn ? 'var(--orange)' : 'var(--blue)'} strokeWidth="3" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function StationDetail({ data, clock, onStartLoad, onBringFrom }: Props) {
  if (!data)
    return (
      <Panel className="station">
        <h2>대여소를 선택하세요</h2>
        <p className="s" style={{ margin: '6px 0 0' }}>지도나 목록에서 누르면 1시간 후 예상과 옮길 수 있는 대수를 보여 드려요.</p>
      </Panel>
    );
  const { station: s, info: v, base: b } = data;
  return (
    <Panel className="station">
      <div className="row">
        <h2>{s.name}</h2>
        <Chip kind={v.k} className="sp">{KIND_LABEL[v.k]}</Chip>
      </div>
      <small>{s.dong} {s.id}</small>
      <div className="station-n">
        <div><small>{clock(0)} 현재</small><b>{b.n}대</b></div>
        <div><small>{clock(60)} 예상</small><b style={{ color: data.in60 < 1 ? 'var(--orange-d)' : 'inherit' }}>{Math.round(data.in60)}대</b></div>
      </div>
      <Sparkline before={data.before} after={data.after} warn={v.k == 'short' && !data.after} />
      <div className="s">
        1시간 동안 대여 {b.o.toFixed(0)}건, 반납 {b.r.toFixed(0)}건 예상
        {data.lost60 >= 1 && <>, <b style={{ color: 'var(--orange-d)' }}>{data.lost60.toFixed(0)}명은 못 빌려요</b></>}
      </div>
      {v.k == 'over' && (
        <Button style={{ width: '100%', marginTop: 10 }} onClick={onStartLoad}>
          {data.loading ? '채울 대여소를 지도에서 누르세요' : `여기서 싣기 (최대 ${v.mv}대)`}
        </Button>
      )}
      {data.canPickFrom && (
        <div className="station-rec">
          <small>가까운 과집 대여소에서 가져오기</small>
          {data.truckBikes > 0 && (
            <Button onClick={() => onBringFrom(null)}><span>트럭에 실은 자전거</span><span>{data.truckBikes}대</span></Button>
          )}
          {data.near.map((r) => (
            <Button key={r.s.i} onClick={() => onBringFrom(r.s.i)}>
              <span>{r.s.name}</span>
              <span style={{ whiteSpace: 'nowrap' }}>{(r.d / 1000).toFixed(1)}km, {r.q}대</span>
            </Button>
          ))}
        </div>
      )}
    </Panel>
  );
}
