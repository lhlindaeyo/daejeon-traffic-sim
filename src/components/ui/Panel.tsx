// 🎨 흰 패널
import type { HTMLAttributes } from 'react';
import './ui.css';

interface Props extends HTMLAttributes<HTMLElement> {
  as?: 'section' | 'header';
}

export function Panel({ as: Tag = 'section', className = '', ...rest }: Props) {
  return <Tag className={`p ${className}`} {...rest} />;
}
