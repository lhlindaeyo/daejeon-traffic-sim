// 🎨 1시간 재생 막대와 결과 요약
import type { ReactNode } from 'react';
import { Panel } from '../ui/Panel';
import { Segmented } from '../ui/Segmented';
import './relocation.css';

export interface ResultSummary {
  lostBefore: number;
  lostAfter: number;
  fixed: number;
  short: number;
  moved: number;
  truckMin: number;
}

interface Props {
  t: number;
  clock: string;
  playing: boolean;
  onToggle: () => void;
  onSeek: (t: number) => void;
  after: 0 | 1;
  onAfter: (v: 0 | 1) => void;
  summary: ResultSummary;
}

export function PlaybackBar({ t, clock, playing, onToggle, onSeek, after, onAfter, summary: r }: Props) {
  const items: [string, ReactNode][] = [
    ['1시간 동안 못 빌리는 건수', <><s>{r.lostBefore.toFixed(0)} →</s> {r.lostAfter.toFixed(0)}건</>],
    ['부족이 풀린 대여소', <>{r.fixed}<s> / {r.short}곳</s></>],
    ['옮긴 자전거', `${r.moved}대`],
    ['트럭 작업 시간', `${r.truckMin}분`],
  ];
  return (
    <Panel>
      <div className="play">
        <button className="play-btn" aria-label={playing ? '멈춤' : '재생'} onClick={onToggle}>{playing ? '❚❚' : '▶'}</button>
        <div className="play-clock">{clock}</div>
        <input type="range" min={0} max={60} value={t} aria-label="0분부터 60분까지" onChange={(e) => onSeek(+e.target.value)} />
        <Segmented value={after} onChange={onAfter} options={[{ label: '재배치 전', value: 0 }, { label: '재배치 후', value: 1 }]} />
      </div>
      <div className="result">
        {items.map(([k, v]) => (
          <div key={k}><small>{k}</small><b>{v}</b></div>
        ))}
      </div>
    </Panel>
  );
}
