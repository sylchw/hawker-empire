import { PALETTE, TRANSPARENT } from '../art/palette';
import type { SpriteDef } from '../art/types';
import { validateSprites } from '../art/validate';

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface SheetLayout {
  readonly width: number;
  readonly height: number;
  readonly rects: ReadonlyMap<string, Rect>;
}

export interface SheetPixels extends SheetLayout {
  readonly data: Uint8ClampedArray<ArrayBuffer>;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Packs sprites left to right, wrapping at maxWidth, with a 1px gap. */
export function layoutSheet(sprites: readonly SpriteDef[], maxWidth = 128): SheetLayout {
  const rects = new Map<string, Rect>();
  let x = 0;
  let y = 0;
  let rowH = 0;
  let width = 0;
  for (const s of sprites) {
    if (x > 0 && x + s.width > maxWidth) {
      x = 0;
      y += rowH + 1;
      rowH = 0;
    }
    rects.set(s.name, { x, y, w: s.width, h: s.height });
    x += s.width + 1;
    width = Math.max(width, x - 1);
    rowH = Math.max(rowH, s.height);
  }
  return { width, height: y + rowH, rects };
}

/** Pure sheet builder: throws on invalid sprites, returns RGBA bytes. */
export function buildSheetPixels(sprites: readonly SpriteDef[], maxWidth = 128): SheetPixels {
  const errors = validateSprites(sprites);
  if (errors.length > 0) throw new Error(errors.join('\n'));
  const layout = layoutSheet(sprites, maxWidth);
  const data = new Uint8ClampedArray(new ArrayBuffer(layout.width * layout.height * 4));
  for (const s of sprites) {
    const r = layout.rects.get(s.name);
    if (!r) continue;
    s.rows.forEach((row, sy) => {
      [...row].forEach((ch, sx) => {
        if (ch === TRANSPARENT) return;
        const hex = PALETTE[ch];
        if (!hex) return;
        const [red, green, blue] = hexToRgb(hex);
        const i = ((r.y + sy) * layout.width + r.x + sx) * 4;
        data[i] = red;
        data[i + 1] = green;
        data[i + 2] = blue;
        data[i + 3] = 255;
      });
    });
  }
  return { ...layout, data };
}

export interface Sheet extends SheetLayout {
  readonly canvas: HTMLCanvasElement;
}

export function drawSheet(sprites: readonly SpriteDef[]): Sheet {
  const px = buildSheetPixels(sprites);
  const canvas = document.createElement('canvas');
  canvas.width = px.width;
  canvas.height = px.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2d canvas unavailable');
  ctx.putImageData(new ImageData(px.data, px.width, px.height), 0, 0);
  return { canvas, width: px.width, height: px.height, rects: px.rects };
}

/** Copies one sprite from the sheet onto a target canvas at an integer scale. */
export function blitSprite(sheet: Sheet, name: string, target: HTMLCanvasElement, scale: number): void {
  const r = sheet.rects.get(name);
  if (!r) throw new Error(`sprite "${name}" not on sheet`);
  target.width = r.w * scale;
  target.height = r.h * scale;
  const ctx = target.getContext('2d');
  if (!ctx) throw new Error('2d canvas unavailable');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet.canvas, r.x, r.y, r.w, r.h, 0, 0, r.w * scale, r.h * scale);
}
