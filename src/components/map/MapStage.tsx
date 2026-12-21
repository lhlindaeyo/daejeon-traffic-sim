// 🎨 3D 지도 무대: features/map의 엔진을 띄우고, 확대 버튼과 안내 문구를 얹습니다.
import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { TashuScene, type SceneView } from '../../features/map/TashuScene';
import './MapStage.css';

interface Props {
  view: SceneView;
  onPick: (i: number) => void;
  /** 페이지에서 카메라를 움직일 때 씁니다 */
  sceneRef: MutableRefObject<TashuScene | null>;
  children?: ReactNode;
  onTraffic: (enabled: boolean) => void;
  tripSource: string;
}

export function MapStage({ view, onPick, sceneRef, children, onTraffic, tripSource }: Props) {
  const stage = useRef<HTMLElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const s = new TashuScene(stage.current!, labels.current!);
    sceneRef.current = s;
    setReady(true);
    return () => {
      s.dispose();
      sceneRef.current = null;
    };
  }, [sceneRef]);

  useEffect(() => {
    if (sceneRef.current) sceneRef.current.onPick = onPick;
  }, [onPick, sceneRef, ready]);

  useEffect(() => {
    sceneRef.current?.setView(view);
  }, [view, sceneRef, ready]);

  return (
    <main className="stage" ref={stage} aria-label="유성구 3D 지도">
      {!ready && <div className="stage-load">3D 지도를 불러오는 중</div>}
      <div className="map-labels" ref={labels} />
      {children}
      <div className="map-traffic">
        {view.showTraffic && Boolean(view.traffic?.slots.slots.length) && (
          <div className="traffic-legend" aria-label="시뮬레이션 교통 혼잡도">
            <span>도로 · 시뮬레이션</span>
            {['원활', '서행', '정체', '매우 정체'].map((label) => <span key={label}>{label}</span>)}
          </div>
        )}
        {view.showTraffic && tripSource !== 'none' && (
          <small>타슈 · {tripSource === 'sumo-demo' ? '시뮬레이션' : tripSource === 'history' ? '대여 이력' : '유사 요일 이력'}</small>
        )}
        <button type="button" aria-pressed={view.showTraffic} onClick={() => onTraffic(!view.showTraffic)}>교통</button>
      </div>
      <div className="map-zoom">
        <button aria-label="확대" onClick={() => sceneRef.current?.zoom(0.75)}>+</button>
        <button aria-label="축소" onClick={() => sceneRef.current?.zoom(1.33)}>−</button>
        <button onClick={() => sceneRef.current?.overview()}>전체</button>
      </div>
    </main>
  );
}
