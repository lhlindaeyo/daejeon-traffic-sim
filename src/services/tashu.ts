import type { BridgeSpeed, DataSource, RemoteBase, StationBase, TrafficNet, TrafficSlots, TashuTrip } from '../types/tashu';

import { isStatic, requestStatic } from './staticData';

interface Stock {
  representative?: boolean;
  estimated: boolean;
  source: DataSource;
  stations: { id: string; n: number }[];
}
interface Demand {
  stations: { id: string; o: number; r: number }[];
}
interface BridgeResponse {
  scenario: BridgeSpeed['scenario'];
  by_15min: { t: string; dunsan_to_research: number | null; research_to_dunsan: number | null }[];
}

async function request<T>(endpoint: string, date: string, min: number): Promise<T | null> {
  if (isStatic) return requestStatic<T>(endpoint, date, min);
  const time = [Math.floor(min / 60), min % 60].map((n) => String(n).padStart(2, '0')).join(':');
  try {
    const res = await fetch(`/api/${endpoint}?${new URLSearchParams({ date, time })}`, {
      signal: AbortSignal.timeout(3000),
    });
    return res.ok ? (await res.json()) as T : null;
  } catch {
    return null;
  }
}

export async function fetchBase(date: string, min: number): Promise<RemoteBase | null> {
  const [stock, demand] = await Promise.all([request<Stock>('stock', date, min), request<Demand>('demand', date, min)]);
  if (!stock || !demand || !Array.isArray(stock.stations) || !Array.isArray(demand.stations)) return null;
  const rates = new Map(demand.stations.map(({ id, o, r }) => [id, { o, r }]));
  const byId: Record<string, StationBase> = Object.create(null);
  for (const { id, n } of stock.stations) {
    const rate = rates.get(id);
    if (rate && [n, rate.o, rate.r].every(Number.isFinite)) byId[id] = { n, ...rate };
  }
  return { key: `${date} ${min}`, source: stock.source, estimated: stock.estimated, representative: stock.representative, byId };
}

export async function fetchWeather(date: string, min: number): Promise<string | null> {
  const result = await request<{ text: string }>('weather', date, min);
  return typeof result?.text === 'string' ? result.text : null;
}

export async function fetchBridge(date: string, min: number): Promise<BridgeSpeed | null> {
  const result = await request<BridgeResponse>('bridge', date, min);
  if (!result || !Array.isArray(result.by_15min)) return null;
  return {
    scenario: result.scenario,
    by15: result.by_15min.map(({ t, dunsan_to_research, research_to_dunsan }) => {
      const [h, m] = t.split(':').map(Number);
      return { t: h * 60 + m, d0: dunsan_to_research, d1: research_to_dunsan };
    }),
  };
}

export async function fetchTrafficNet(): Promise<TrafficNet | null> {
  return request<TrafficNet>('traffic/network', '', 0);
}
export const fetchTraffic = (date: string, min: number) => request<TrafficSlots>('traffic', date, min);
export const fetchTrips = (date: string, min: number) =>
  request<{ source: string; trips: TashuTrip[] }>('tashu/trips', date, min);
