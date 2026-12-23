import type { Particle } from '../ui/effects/particles';

export const FX_COLORS = ['#c7352e', '#f6c445', '#7db35a', '#c96ba0', '#4f74b8'] as const;

const INK = '#2b1f2e';
const CREAM = '#fff4dc';
const SKIN = '#efc29a';

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export function drawParticles(ctx: CanvasRenderingContext2D, ps: readonly Particle[]): void {
  for (const p of ps) {
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    if (p.kind === 'coin') {
      ctx.fillStyle = INK;
      ctx.fillRect(x - 6, y - 6, 12, 12);
      ctx.fillStyle = '#f6c445';
      ctx.fillRect(x - 5, y - 5, 10, 10);
      ctx.fillStyle = '#c98a4b';
      ctx.fillRect(x - 2, y - 3, 4, 6);
      if (p.label) {
        ctx.font = 'bold 14px ui-monospace, Menlo, monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = INK;
        ctx.fillText(p.label, x + 10, y - 14 + 1);
        ctx.fillStyle = CREAM;
        ctx.fillText(p.label, x + 9, y - 14);
      }
    } else if (p.kind === 'confetti') {
      ctx.fillStyle = FX_COLORS[p.color % FX_COLORS.length]!;
      ctx.fillRect(x, y, 6, 4);
    } else {
      const fade = 1 - p.lifeMs / p.maxLifeMs;
      ctx.globalAlpha = Math.max(0.2, fade);
      ctx.fillStyle = FX_COLORS[p.color % FX_COLORS.length]!;
      ctx.fillRect(x, y, 5, 5);
      ctx.globalAlpha = 1;
    }
  }
}

/** String of lanterns along the top of the scene; `phase` flips the colours. */
export function drawLights(ctx: CanvasRenderingContext2D, box: Box, phase: number): void {
  const n = Math.max(6, Math.floor(box.w / 32));
  const gap = box.w / n;
  ctx.fillStyle = INK;
  ctx.fillRect(box.x, box.y + 5, box.w, 2);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = (i + phase) % 2 === 0 ? '#c7352e' : '#f6c445';
    const x = Math.round(box.x + gap * (i + 0.5));
    ctx.fillRect(x - 5, box.y + 8, 10, 12);
    ctx.fillStyle = INK;
    ctx.fillRect(x - 5, box.y + 8, 10, 2);
  }
}

/** A row of cheering figures along the bottom of the scene, arms up. */
export function drawCrowd(ctx: CanvasRenderingContext2D, box: Box, beat: number): void {
  const n = Math.max(5, Math.floor(box.w / 56));
  const gap = box.w / n;
  const base = box.y + box.h - 6;
  for (let i = 0; i < n; i++) {
    const hop = (i + beat) % 2 === 0 ? 6 : 0;
    const x = Math.round(box.x + gap * (i + 0.5));
    const y = base - hop;
    ctx.fillStyle = FX_COLORS[i % FX_COLORS.length]!;
    ctx.fillRect(x - 8, y - 22, 16, 18);
    ctx.fillStyle = SKIN;
    ctx.fillRect(x - 6, y - 34, 12, 12);
    ctx.fillStyle = INK;
    ctx.fillRect(x - 6, y - 36, 12, 4);
    ctx.fillRect(x - 3, y - 29, 2, 2);
    ctx.fillRect(x + 2, y - 29, 2, 2);
    ctx.fillStyle = SKIN;
    ctx.fillRect(x - 12, y - 38, 4, 16);
    ctx.fillRect(x + 8, y - 38, 4, 16);
  }
}

/** A speech bubble with a smile, for the cook. */
export function drawSmile(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = INK;
  ctx.fillRect(x - 15, y - 15, 30, 26);
  ctx.fillRect(x - 3, y + 11, 6, 5);
  ctx.fillStyle = CREAM;
  ctx.fillRect(x - 13, y - 13, 26, 22);
  ctx.fillRect(x - 2, y + 9, 4, 5);
  ctx.fillStyle = INK;
  ctx.fillRect(x - 7, y - 8, 4, 4);
  ctx.fillRect(x + 3, y - 8, 4, 4);
  ctx.fillRect(x - 7, y, 2, 3);
  ctx.fillRect(x - 5, y + 2, 10, 2);
  ctx.fillRect(x + 5, y, 2, 3);
}
