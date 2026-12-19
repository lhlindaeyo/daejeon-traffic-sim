// 🎨 − 숫자 + 조절기
import './ui.css';

interface Props {
  value: number;
  onStep: (d: -1 | 1) => void;
  /** 화면 읽기용 이름, 예: "최대 적재" */
  label: string;
  unit?: string;
}

export function Stepper({ value, onStep, label, unit = '' }: Props) {
  return (
    <span className="step">
      <button aria-label={`${label} 줄이기`} onClick={() => onStep(-1)}>−</button>
      <b>{value}{unit}</b>
      <button aria-label={`${label} 늘리기`} onClick={() => onStep(1)}>+</button>
    </span>
  );
}
