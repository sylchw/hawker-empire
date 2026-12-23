export const SCENE_HEIGHT = 160;
export const STALL_X = 6;
export const STALL_Y = 72;
export const QUEUE_X = 12;
export const QUEUE_STEP = 11;
export const TABLE_X = 72;
export const TABLE_W = 32;

export function tableCount(width: number): number {
  return Math.max(0, Math.floor((width - TABLE_X) / TABLE_W));
}

export function maxQueue(width: number): number {
  return Math.max(1, Math.floor((width - 16 - QUEUE_X) / QUEUE_STEP) + 1);
}
