// 🎨 작업 목록: 어디서 어디로 몇 대, 도착 예정 시각, 되돌리기, 1시간 후 보기
import { Button } from '../ui/Button';
import { Panel } from '../ui/Panel';
import { Stepper } from '../ui/Stepper';
import './relocation.css';

export interface JobRow {
  from: string;
  to: string;
  q: number;
  /** 끝나는 시각(분) */
  end: number;
}

interface Props {
  rows: JobRow[];
  totalMin: number;
  clock: (m: number) => string;
  canUndo: boolean;
  ran: boolean;
  onStep: (k: number, d: number) => void;
  onDelete: (k: number) => void;
  onUndo: () => void;
  onRun: () => void;
}

export function JobList({ rows, totalMin, clock, canUndo, ran, onStep, onDelete, onUndo, onRun }: Props) {
  return (
    <Panel className="jobs">
      <div className="row">
        <h2>작업 목록</h2>
        <small>{rows.length ? `${Math.round(totalMin)}분 걸려요` : ''}</small>
        <Button className="sp" disabled={!canUndo} onClick={onUndo}>되돌리기</Button>
      </div>
      <ol>
        {rows.length ? (
          rows.map((j, k) => (
            <li key={k}>
              <div>
                <span className="a">{j.from}</span>
                <span className="b">{j.to}</span>
              </div>
              <Stepper label="한 대" value={j.q} onStep={(d) => onStep(k, d)} />
              <small className={j.end > 60 ? 'late' : ''}>{j.end > 60 ? '1시간 안에 끝나지 않아요' : `${clock(Math.ceil(j.end))} 도착 예정`}</small>
              <button className="x" onClick={() => onDelete(k)}>삭제</button>
            </li>
          ))
        ) : (
          <li style={{ display: 'block' }} className="s">아직 작업이 없어요. 파란 대여소를 누른 뒤 주황 대여소를 누르세요.</li>
        )}
      </ol>
      <Button variant="primary" onClick={onRun}>{ran ? '다시 재생' : '1시간 후 보기'}</Button>
    </Panel>
  );
}
