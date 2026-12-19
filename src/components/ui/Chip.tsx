// 🎨 작은 상태 칩. kind에 따라 파랑(과집)·주황(부족)·회색
import type { ReactNode } from 'react';
import './ui.css';

export function Chip({ kind, className = '', children }: { kind?: string; className?: string; children: ReactNode }) {
  return <span className={`c ${kind ?? ''} ${className}`}>{children}</span>;
}
