export const isStatic = import.meta.env.VITE_DATA_MODE === 'static';

interface Manifest {
  dates: string[];
  control_start: string;
  history_range: [string, string];
  sim_window: [string, string];
  scenarios: string[];
  weather: { text: string; source: 'fixed' };
}

interface DailyTrips {
  trips: { a: string; b: string; t0: number; t1: number; source: string }[];
}

async function file<T>(path: string): Promise<T | null> {
  try {
    const result = await fetch(`${import.meta.env.BASE_URL}data/${path}`, { signal: AbortSignal.timeout(3000) });
    return result.ok ? await result.json() as T : null;
  } catch {
    return null;
  }
}

let manifest: Promise<Manifest | null> | undefined;
export function staticManifest() {
  return manifest ??= file<Manifest>('manifest.json');
}

const weekend = (day: string) => [0, 6].includes(new Date(day + 'T00:00:00Z').getUTCDay());
const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));

function representative(dates: string[], day: string) {
  if (dates.includes(day)) return day;
  const sameType = dates.filter((candidate) => weekend(candidate) === weekend(day));
  return [...(sameType.length ? sameType : dates)].sort((a, b) =>
    Math.abs(Date.parse(a) - Date.parse(day)) - Math.abs(Date.parse(b) - Date.parse(day)))[0];
}

export async function requestStatic<T>(endpoint: string, date: string, min: number): Promise<T | null> {
  const config = await staticManifest();
  if (!config) return null;
  if (endpoint === 'weather') return config.weather as T;
  if (endpoint === 'traffic/network') return file<T>('traffic/network.json');
  const day = representative(config.dates, date);
  if (!day) return null;
  const scenario = date < config.control_start ? 'pre' : 'post';
  const inWindow = minutes(config.sim_window[0]) <= min && min < minutes(config.sim_window[1]);
  if (endpoint === 'bridge') {
    return config.scenarios.includes(scenario) ? file<T>(`api/bridge/${scenario}.json`) : null;
  }
  if (endpoint === 'traffic') {
    const empty = { scenario, source: 'none', slot_min: 15, slots: [] };
    if (!config.scenarios.includes(scenario) || !inWindow) return empty as T;
    const traffic = await file<{ slots: { t: string }[] }>(`traffic/${scenario}.json`);
    return (traffic ? { ...traffic, slots: traffic.slots.filter(({ t }) => {
      const start = minutes(t);
      return start + 15 > min && start <= min + 60;
    }) } : empty) as T;
  }
  if (endpoint === 'tashu/trips') {
    const historyDays = config.dates.filter((d) => config.history_range[0] <= d && d <= config.history_range[1]);
    const tripDay = scenario === 'pre' && !config.scenarios.includes('pre') ? representative(historyDays, date) ?? day : day;
    const payload = await file<DailyTrips>(`trips/${tripDay}.json`);
    const trips = payload?.trips.filter((trip) => min <= trip.t0 && trip.t0 <= min + 60).slice(0, 2000) ?? [];
    const source = trips.some((trip) => trip.source === 'sumo-demo') ? 'sumo-demo'
      : tripDay === date && trips.some((trip) => trip.source === 'history') ? 'history' : 'history-nearest';
    return { source, trips: trips.map(({ a, b, t0, t1 }) => ({ a, b, t0: t0 - min, t1: t1 - min })) } as T;
  }
  const clock = [Math.floor(min / 60), min % 60].map((n) => String(n).padStart(2, '0')).join('');
  if (endpoint === 'stock') {
    const stock = await file<{ source: string; estimated: boolean }>(`api/stock/${day}/${clock}.json`);
    if (!stock) return null;
    const historyDays = config.dates.filter((d) => config.history_range[0] <= d && d <= config.history_range[1]);
    const historyDay = representative(historyDays, date);
    const chosen = stock.source === 'sumo-demo' && scenario === 'pre' && historyDay
      ? await file<typeof stock>(`api/stock/${historyDay}/${clock}.json`) : stock;
    return chosen ? { ...chosen, representative: day !== date, estimated: true } as T : null;
  }
  return file<T>(`api/${endpoint}/${day}/${clock}.json`);
}
