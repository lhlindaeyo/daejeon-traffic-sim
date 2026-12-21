// 🎨 화면 조립: 3D 지도 위에 탭별 패널을 배치합니다. 데이터와 동작은 useTashuSim에서 받습니다.
import { useCallback, useEffect, useRef } from 'react';
import { AppHeader } from '../components/layout/AppHeader';
import { AppLayout } from '../components/layout/AppLayout';
import { MapHint } from '../components/map/MapHint';
import { MapStage } from '../components/map/MapStage';
import { JobList } from '../components/relocation/JobList';
import { PlaybackBar } from '../components/relocation/PlaybackBar';
import { StationDetail } from '../components/relocation/StationDetail';
import { StationFinder } from '../components/relocation/StationFinder';
import { WorkConditions } from '../components/relocation/WorkConditions';
import { RouteCompare } from '../components/bridge/RouteCompare';
import { RouteSteps } from '../components/bridge/RouteSteps';
import { TripConditions } from '../components/bridge/TripConditions';
import { useTashuSim } from '../hooks/useTashuSim';
import { DEPOTS, DONGS, STATIONS } from '../features/simulation/stations';
import { PLACES } from '../features/simulation/bridge';
import type { TashuScene } from '../features/map/TashuScene';
import { clock as fmt } from '../utils/format';

export function SimulatorPage() {
  const sim = useTashuSim();
  const { actions: a, tab } = sim;
  const scene = useRef<TashuScene | null>(null);
  const clock = (m: number) => fmt(sim.now.min, m);

  // 탭을 바꾸면 그 탭의 기본 시점으로
  useEffect(() => {
    const id = setTimeout(() => scene.current?.home(), 0);
    return () => clearTimeout(id);
  }, [tab]);

  const pickRef = useRef(a.pick);
  pickRef.current = a.pick;
  const onPick = useCallback((i: number) => pickRef.current(i), []);

  const header = (
    <AppHeader
      tab={tab} onTab={a.setTab}
      mode={sim.mode} onMode={a.setMode}
      date={sim.now.date} onDate={a.setDate}
      time={sim.now.min} onTime={a.setTime}
      weather={sim.weather} dataLabel={sim.dataLabel} loading={sim.loading}
    />
  );

  const showHint = tab == 1 && !(sim.ran && sim.src == null);

  return (
    <>
      <MapStage view={sim.sceneView} onPick={onPick} sceneRef={scene} onTraffic={sim.setShowTraffic} tripSource={sim.tripSource}>
        {showHint && <MapHint loadingFrom={sim.src != null ? STATIONS[sim.src].name : null} onCancel={a.cancelLoad} />}
      </MapStage>
      {tab == 1 ? (
        <AppLayout
          tab={1}
          header={header}
          left={
            <>
              <WorkConditions
                depots={DEPOTS.map((d) => d.name)}
                from={sim.truck.from} onFrom={a.setFrom}
                cap={sim.truck.cap} onCap={a.stepCap}
                onboard={sim.truck.onb} onOnboard={a.stepOnb}
              />
              <StationFinder
                filter={sim.filter} onFilter={a.setFilter} counts={sim.counts}
                dongs={DONGS} dong={sim.dong}
                onDong={(d) => {
                  a.setDong(d);
                  if (d) scene.current?.focusArea(d);
                  else scene.current?.home();
                }}
                rows={sim.rows} info={sim.info} stock={(i) => sim.base[i].n}
                selected={sim.sel}
                onPick={(i) => {
                  a.pick(i);
                  scene.current?.focusStation(i);
                }}
              />
            </>
          }
          right={
            <>
              <StationDetail data={sim.detail} clock={clock} onStartLoad={a.startLoad} onBringFrom={(from) => sim.sel != null && a.addJob(from, sim.sel)} />
              <JobList
                rows={sim.jobs.map((j, k) => ({
                  from: j.a == null ? '트럭에 실은 자전거' : STATIONS[j.a].name,
                  to: STATIONS[j.b].name,
                  q: sim.plan.js[k].q,
                  end: sim.plan.js[k].end,
                }))}
                totalMin={sim.plan.end}
                clock={clock}
                canUndo={sim.canUndo}
                ran={!!sim.ran}
                onStep={a.stepJob}
                onDelete={a.deleteJob}
                onUndo={a.undo}
                onRun={() => a.run()}
              />
            </>
          }
          mid={
            sim.summary && (
              <PlaybackBar
                t={sim.t} clock={clock(sim.t)} playing={sim.playing}
                onToggle={a.togglePlay} onSeek={a.seek}
                after={sim.ba} onAfter={a.setBa}
                summary={sim.summary}
              />
            )
          }
        />
      ) : (
        <AppLayout
          tab={2}
          header={header}
          left={
            <TripConditions
              trip={sim.trip}
              vbSource={sim.vbSource}
              origins={PLACES[sim.trip.dir]}
              dests={PLACES[1 - sim.trip.dir]}
              clock={clock}
              onDir={a.setDir}
              onChange={a.setTrip}
            />
          }
          right={<RouteSteps route={sim.routes[sim.activeCard]} card={sim.activeCard} />}
          mid={<RouteCompare routes={sim.routes} active={sim.activeCard} ran={!!sim.ran} dep={sim.trip.dep} clock={clock} onChoose={a.chooseCard} />}
        />
      )}
    </>
  );
}
