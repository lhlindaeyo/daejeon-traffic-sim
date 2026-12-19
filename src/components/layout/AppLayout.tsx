// 🎨 화면 배치: 머리글, 왼쪽, 오른쪽, 아래 가운데
import type { ReactNode } from 'react';
import './AppLayout.css';

interface Props {
  tab: 1 | 2;
  header: ReactNode;
  left: ReactNode;
  right: ReactNode;
  mid?: ReactNode;
}

export function AppLayout({ tab, header, left, right, mid }: Props) {
  return (
    <div className="ui">
      {header}
      <div className={`ui-left tab${tab}`}>{left}</div>
      <div className={`ui-right tab${tab}`}>{right}</div>
      {mid && <div className={`ui-mid tab${tab}`}>{mid}</div>}
    </div>
  );
}
