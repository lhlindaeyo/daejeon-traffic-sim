// 🎨 순수 UI: props만 받아서 그립니다. 동작은 onClick으로 바깥에서 받습니다.
import type { ButtonHTMLAttributes } from 'react';
import './Button.css';

export function Button(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className="ui-button" {...props} />;
}
