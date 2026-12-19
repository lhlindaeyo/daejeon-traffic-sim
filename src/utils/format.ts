/** 시작 시각(분)에서 m분 뒤를 "18:05" 꼴로 */
export const clock = (start: number, m = 0) => {
  const v = start + m;
  return String(Math.floor(v / 60) % 24).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0');
};

export const KIND_LABEL = { over: '과집', short: '부족', ok: '적정' } as const;
export const LEG_LABEL = { walk: '걷기', wait: '대기', bus: '버스', bike: '타슈' } as const;
