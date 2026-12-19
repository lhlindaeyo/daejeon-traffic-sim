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
}

export function MapStage({ view, onPick, sceneRef, children }: Props) {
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
      <div className="map-zoom">
        <button aria-label="확대" onClick={() => sceneRef.current?.zoom(0.75)}>+</button>
        <button aria-label="축소" onClick={() => sceneRef.current?.zoom(1.33)}>−</button>
        <button onClick={() => sceneRef.current?.overview()}>전체</button>
      </div>
    </main>
  );
}
