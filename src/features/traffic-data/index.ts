// ⚙️ 지도 원본 데이터: 유성구와 만년동의 행정동 경계, 대여소, 도로, 버스 노선, 장식용 건물과 나무.
// 행정동 경계: 통계청 SGIS, vuski/admdongkor (CC BY 4.0)
import raw from './yuseong.json';
import type { MapData } from '../../types/tashu';

export const MAP = raw as unknown as MapData;

/** 지도 1칸 = 40m */
export const CELL_M = 40;
