// 🎨 둘 이상 중 하나 고르기. tabs면 탭으로 동작합니다.
import './ui.css';

interface Props<V> {
  options: { label: string; value: V; disabled?: boolean; title?: string }[];
  value: V;
  onChange: (v: V) => void;
  tabs?: boolean;
  className?: string;
  'aria-label'?: string;
}

export function Segmented<V extends string | number>({ options, value, onChange, tabs, className = '', ...rest }: Props<V>) {
  return (
    <div className={`seg ${className}`} role={tabs ? 'tablist' : undefined} aria-label={rest['aria-label']}>
      {options.map((o) => (
        <button
          key={o.value}
          disabled={o.disabled}
          title={o.title}
          role={tabs ? 'tab' : undefined}
          aria-selected={tabs ? value == o.value : undefined}
          aria-pressed={tabs ? undefined : value == o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
