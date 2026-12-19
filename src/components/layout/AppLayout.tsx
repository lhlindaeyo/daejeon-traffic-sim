// 🎨 화면 배치: 헤더 + 사이드바 + 지도 영역
import type { ReactNode } from 'react';
import './AppLayout.css';

interface Props {
  sidebar: ReactNode;
  children: ReactNode;
}

export function AppLayout({ sidebar, children }: Props) {
  return (
    <div className="app-layout">
      <header className="app-header">대전 교통 시뮬레이터</header>
      <aside className="app-sidebar">{sidebar}</aside>
      <main className="app-main">{children}</main>
    </div>
  );
}
