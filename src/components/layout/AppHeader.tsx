// 🎨 머리글: 로고, 탭, 실시간/과거 재현, 날짜와 시각
import { isStatic } from '../../services/staticData';
import { Chip } from '../ui/Chip';
import { Panel } from '../ui/Panel';
import { Segmented } from '../ui/Segmented';
import { clock } from '../../utils/format';

/** 05:00 ~ 22:50, 10분 간격 */
const TIMES = Array.from({ length: 108 }, (_, i) => i * 10 + 300);

interface Props {
  tab: 1 | 2;
  onTab: (t: 1 | 2) => void;
  mode: 0 | 1;
  onMode: (m: 0 | 1) => void;
  date: string;
  onDate: (d: string) => void;
  time: number;
  onTime: (m: number) => void;
  weather: string;
  dataLabel: string;
  loading?: boolean;
}

export function AppHeader({ tab, onTab, mode, onMode, date, onDate, time, onTime, weather, dataLabel, loading }: Props) {
  return (
    <Panel as="header" className="app-header">
      <img alt="타슈로" src={`${import.meta.env.BASE_URL}tashu-logo.png`} />
      <h1>재배치 시뮬레이터</h1>
      <Segmented tabs value={tab} onChange={onTab} options={[{ label: '재배치', value: 1 }, { label: '대덕대교 시간 비교', value: 2 }]} />
      <div className="app-when">
        <Segmented value={mode} onChange={onMode} options={[{ label: '실시간', value: 0, disabled: isStatic, title: isStatic ? '배포판은 과거 재현만 지원합니다' : undefined }, { label: '과거 재현', value: 1 }]} />
        <input className="f" type="date" aria-label="날짜" value={date} disabled={!mode} onChange={(e) => onDate(e.target.value)} />
        <select className="f" aria-label="시작 시각" value={time} disabled={!mode} onChange={(e) => onTime(+e.target.value)}>
          {TIMES.map((m) => <option key={m} value={m}>{clock(m)}</option>)}
        </select>
        <Chip className="app-weather">{weather}</Chip>
        <Chip kind={!loading && dataLabel === '예시 수치' ? 'short' : undefined}>{loading ? '불러오는 중' : dataLabel}</Chip>
      </div>
    </Panel>
  );
}
