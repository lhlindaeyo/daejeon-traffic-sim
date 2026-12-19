// 🎨 혼잡도를 색상 배지로 보여 줍니다.
const levels = [
  { max: 0.4, label: '원활', color: 'var(--color-traffic-smooth)' },
  { max: 0.7, label: '서행', color: 'var(--color-traffic-slow)' },
  { max: 1, label: '정체', color: 'var(--color-traffic-jam)' },
];

export function CongestionBadge({ value }: { value: number }) {
  const level = levels.find((l) => value <= l.max) ?? levels[levels.length - 1];
  return (
    <span style={{ color: level.color, fontWeight: 600 }}>{level.label}</span>
  );
}
