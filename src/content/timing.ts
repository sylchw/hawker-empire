/** Real milliseconds in one game month at 1x. */
export const MONTH_MS = 20_000;

/** Longest real time one frame may count, so a stalled tab cannot skip months. */
export const MAX_FRAME_MS = 1_000;

export const SPEED_FACTOR = { 1: 1, 2: 2, 4: 4 } as const;
