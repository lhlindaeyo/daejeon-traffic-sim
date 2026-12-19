// 🎨 버튼: primary(주황, 큰 버튼), soft(연파랑)
import type { ButtonHTMLAttributes } from 'react';
import './ui.css';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'soft';
}

export function Button({ variant = 'soft', className = '', ...rest }: Props) {
  return <button className={`${variant == 'primary' ? 'b1' : 'b2'} ${className}`} {...rest} />;
}
