// 🎨 메인 화면 조립. 데이터는 hooks에서 받아옵니다 (지금은 mock).
import { AppLayout } from '../components/layout/AppLayout';
import { Button } from '../components/ui/Button';
import { CongestionBadge } from '../components/ui/CongestionBadge';
import { useIntersections } from '../hooks/useIntersections';
import { useSimulation } from '../hooks/useSimulation';

export function MainPage() {
  const intersections = useIntersections();
  const { status, start } = useSimulation();

  const sidebar = (
    <>
      <Button onClick={start} disabled={status === 'running'}>
        {status === 'running' ? '실행 중…' : '시뮬레이션 시작'}
      </Button>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {intersections.map((i) => (
          <li key={i.id} style={{ padding: 'var(--space-2) 0' }}>
            {i.name} · <CongestionBadge value={i.congestion} />
          </li>
        ))}
      </ul>
    </>
  );

  return (
    <AppLayout sidebar={sidebar}>
      <div style={{ display: 'grid', placeItems: 'center', height: '100%', color: 'var(--color-text-muted)' }}>
        지도 영역 (features/map에서 연결 예정)
      </div>
    </AppLayout>
  );
}
