import { DISHES } from '../content/dishes';
import { SPRITES } from '../art/registry';
import { PALETTE } from '../art/palette';
import { drawSheet, type Rect, type Sheet } from './spriteSheet';
import { lookFor, type Look } from './look';
import { QUEUE_STEP, QUEUE_X, SCENE_HEIGHT, STALL_X, STALL_Y, TABLE_W, TABLE_X } from './layout';
import type { SceneModel } from './sceneModel';

const TICKS_PER_SECOND = 6;
const DAY_SECONDS = 60;
const DAY_START = 0.3;
const FLOOR_Y = 88;
const WALL_Y = 28;
const COUNTER_Y = STALL_Y + 48;
const QUEUE_FEET = 146;
const WALKAWAY_FEET = 156;
const PASSERBY_FEET = 134;
const SEAT_ROWS = 14;
const LAMP_XS = [14, 46, 78, 110, 142, 174, 206, 238] as const;

let sheetCache: Sheet | null = null;

function getSheet(): Sheet {
  sheetCache ??= drawSheet(SPRITES);
  return sheetCache;
}

export interface Light {
  readonly night: number;
  readonly warm: number;
}

/** Cosmetic light for a day fraction: 0.3 is bright lunch, 0.6 warm dinner, 0.8 dark. */
export function lightAt(day: number): Light {
  const c = Math.cos(2 * Math.PI * (day - DAY_START));
  const night = Math.min(1, Math.max(0, (-c - 0.15) / 0.75));
  const d = Math.abs(((day - 0.6 + 1.5) % 1) - 0.5);
  const warm = Math.max(0, 1 - d / 0.14);
  return { night, warm };
}

interface Actor {
  feet: number;
  draw: () => void;
}

export interface StallScene {
  draw(model: SceneModel, timeMs: number): void;
}

export function createStallScene(canvas: HTMLCanvasElement, reducedMotion: () => boolean): StallScene {
  const sheet = getSheet();
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2d canvas unavailable');
  const rect = (name: string): Rect => {
    const r = sheet.rects.get(name);
    if (!r) throw new Error(`sprite "${name}" not on sheet`);
    return r;
  };
  const poses = ['walk-0', 'walk-1', 'walk-2', 'walk-3', 'idle-0', 'idle-1'] as const;
  const bodies = [0, 1, 2].map((s) => poses.map((p) => rect(`cust-body-${s}-${p}`)));
  const tops = [0, 1, 2, 3].map((i) => rect(`cust-top-${i}`));
  const hairs = [0, 1, 2, 3].map((i) => rect(`cust-hair-${i}`));
  const bottoms = [0, 1, 2].map((i) => rect(`cust-bottom-${i}`));
  const cookIdle = [rect('hawker-cook'), rect('hawker-cook-idle-1')];
  const cookCook = [0, 1, 2, 3].map((i) => rect(`hawker-cook-cook-${i}`));
  const cookTired = [rect('hawker-cook-tired-0'), rect('hawker-cook-tired-1')];
  const kebab = (id: string) => id.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  const stalls: Readonly<Record<string, ReturnType<typeof rect>>> = Object.fromEntries(DISHES.map((d) => [d.id, rect(`${kebab(d.id)}-stall`)]));
  const dishes: Readonly<Record<string, ReturnType<typeof rect>>> = Object.fromEntries(DISHES.map((d) => [d.id, rect(d.id === 'chickenRice' ? 'chicken-rice' : `rush-${d.id}-1`)]));
  const steam = [0, 1, 2].map((i) => rect(`dish-steam-${i}`));
  const table = rect('table-stool');
  const floor = rect('floor-tile');
  const wall = rect('wall-tile');
  const actors: Actor[] = [];

  const spr = (r: Rect, x: number, y: number, h: number = r.h) => {
    ctx.drawImage(sheet.canvas, r.x, r.y, r.w, h, Math.round(x), Math.round(y), r.w, h);
  };
  const fill = (key: string, x: number, y: number, w: number, h: number, alpha = 1) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = PALETTE[key] ?? '#000';
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
    ctx.globalAlpha = 1;
  };

  const person = (look: Look, pose: number, x: number, feet: number, clip?: number) => {
    const y = feet - 24;
    const body = bodies[look.skin]?.[pose];
    const bottom = bottoms[look.bottom];
    const top = tops[look.top];
    const hair = hairs[look.hair];
    if (!body || !bottom || !top || !hair) return;
    spr(body, x, y, clip);
    if (!clip) spr(bottom, x, y);
    spr(top, x, y, clip);
    spr(hair, x, y, clip);
  };

  const backdrop = (w: number, tick: number, still: boolean) => {
    fill('t', 0, 0, w, WALL_Y);
    for (let y = WALL_Y; y < FLOOR_Y; y += wall.h) {
      for (let x = 0; x < w; x += wall.w) spr(wall, x, y, Math.min(wall.h, FLOOR_Y - y));
    }
    fill('d', 0, 0, w, 12);
    fill('c', 0, 12, w, 2);
    for (let x = 20; x < w; x += 40) fill('b', x, 0, 2, 14);
    for (let x = 0; x < w; x += 48) {
      fill('b', x + 8, 16, 32, 1);
      fill('b', x + 8, 26, 32, 1);
      fill('b', x + 23, 16, 1, 11);
    }
    fill('c', 0, WALL_Y - 2, w, 2);
    const fanX = Math.round(w * 0.62);
    if (still || tick % 2 === 0) fill('b', fanX - 8, 17, 16, 2);
    else fill('b', fanX - 1, 14, 2, 13);
    fill('c', fanX - 1, 14, 2, 3);
    for (let i = 0; i < 3; i++) {
      const x = 80 + i * 56;
      if (x + 44 > w) break;
      const awning = (['m', 'u', 'o'] as const)[i] ?? 'm';
      fill('a', x, 48, 44, 38);
      fill('b', x + 2, 56, 40, 24);
      fill(awning, x - 2, 44, 48, 8);
      fill('f', x - 2, 52, 48, 1);
      fill('x', x + 6, 40, 32, 5);
      fill('a', x + 8, 42, 28, 1);
      fill('i', x, 80, 44, 6);
      fill('h', x, 84, 44, 2);
      fill('c', x + 10 + i * 6, 62, 6, 6);
      fill('d', x + 28, 66, 8, 3);
    }
  };

  const floorTiles = (w: number) => {
    for (let y = FLOOR_Y, row = 0; y < SCENE_HEIGHT; y += floor.h, row++) {
      for (let x = row % 2 === 0 ? 0 : -8; x < w; x += floor.w) spr(floor, x, y, Math.min(floor.h, SCENE_HEIGHT - y));
    }
  };

  const lamps = (w: number, light: Light) => {
    for (const x of LAMP_XS) {
      if (x + 4 > w) break;
      fill('a', x + 1, 14, 1, 4);
      fill('k', x - 1, 18, 5, 6);
      fill('x', x, 19, 3, 3);
      fill('a', x - 1, 24, 5, 1);
      if (light.night > 0.05) {
        fill('x', x - 5, 18, 13, 8, light.night * 0.12);
        fill('x', x - 3, 20, 9, 5, light.night * 0.18);
      }
    }
  };

  return {
    draw(model, timeMs) {
      const w = canvas.width;
      const still = reducedMotion();
      const rate = still ? TICKS_PER_SECOND / 2 : TICKS_PER_SECOND;
      const tick = Math.floor((timeMs / 1000) * rate);
      const day = (DAY_START + timeMs / 1000 / (DAY_SECONDS * (still ? 4 : 1))) % 1;
      const light = lightAt(day);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, SCENE_HEIGHT);

      backdrop(w, tick, still);
      floorTiles(w);
      lamps(w, light);

      const stall = stalls[model.dish] ?? stalls.chickenRice!;
      const dish = dishes[model.dish] ?? dishes.chickenRice!;
      spr(stall, STALL_X, STALL_Y);
      if (model.oldDays) {
        // A hand-painted wooden signboard above the stall.
        ctx.fillStyle = '#7A4A2A';
        ctx.fillRect(STALL_X + 6, STALL_Y - 5, 52, 6);
        ctx.fillStyle = '#E8C77A';
        for (let x = 10; x < 54; x += 6) ctx.fillRect(STALL_X + x, STALL_Y - 3, 4, 2);
      }
      if (model.look?.sign) {
        ctx.fillStyle = model.look.sign;
        ctx.fillRect(STALL_X + 22, STALL_Y + 2, 20, 4);
        ctx.fillStyle = '#FFF4DC';
        ctx.fillRect(STALL_X + 24, STALL_Y + 3, 16, 2);
      }
      if (model.helper) {
        const helper = cookIdle[(Math.floor(tick / 3) + 1) % cookIdle.length];
        if (helper) spr(helper, STALL_X + 14, COUNTER_Y - 18, 18);
      }
      const cookFrames = model.cook === 'cooking' ? cookCook : model.cook === 'tired' ? cookTired : cookIdle;
      const beat = model.cook === 'cooking' ? Math.floor(tick / (3 - model.cookPace)) : Math.floor(tick / 3);
      const cook = cookFrames[beat % cookFrames.length];
      if (cook) spr(cook, STALL_X + 34, COUNTER_Y - 18, 18);
      if (model.oldDays && !model.look?.apron) {
        // The cook's white singlet.
        ctx.fillStyle = '#F4F1E8';
        ctx.fillRect(STALL_X + 40, COUNTER_Y - 9, 6, 5);
      }
      if (model.look?.apron) {
        ctx.fillStyle = model.look.apron;
        ctx.fillRect(STALL_X + 40, COUNTER_Y - 7, 6, 7);
      }
      ctx.drawImage(sheet.canvas, stall.x, stall.y + 48, stall.w, 12, STALL_X, COUNTER_Y, stall.w, 12);
      spr(dish, STALL_X + 14, COUNTER_Y - 15);
      if (model.oldDays) {
        // A transistor radio on the counter.
        ctx.fillStyle = '#3B3B44';
        ctx.fillRect(STALL_X + 50, COUNTER_Y - 5, 8, 5);
        ctx.fillStyle = '#C9B37E';
        ctx.fillRect(STALL_X + 51, COUNTER_Y - 4, 3, 3);
        ctx.fillRect(STALL_X + 56, COUNTER_Y - 8, 1, 3);
      }
      if (model.look?.cat) {
        // The stall cat sits by the counter: body, head and two ears.
        ctx.fillStyle = model.look.cat;
        ctx.fillRect(STALL_X + 2, COUNTER_Y + 8, 7, 4);
        ctx.fillRect(STALL_X + 8, COUNTER_Y + 5, 4, 4);
        ctx.fillRect(STALL_X + 8, COUNTER_Y + 4, 1, 1);
        ctx.fillRect(STALL_X + 11, COUNTER_Y + 4, 1, 1);
        ctx.fillRect(STALL_X + 1, COUNTER_Y + 7, 1, 3);
      }
      if (model.steam) {
        ctx.globalAlpha = 0.85;
        const s = steam[Math.floor(tick / 2) % 3];
        const s2 = steam[(Math.floor(tick / 2) + 1) % 3];
        if (s) spr(s, STALL_X + 14, COUNTER_Y - 29);
        if (s2) spr(s2, STALL_X + 38, COUNTER_Y - 36);
        ctx.globalAlpha = 1;
      }

      actors.length = 0;
      for (let t = 0; t < model.tableTotal; t++) {
        const tx = TABLE_X + t * TABLE_W;
        const ty = 100;
        actors.push({
          feet: ty + 24,
          draw: () => {
            for (let side = 0; side < 2; side++) {
              const k = t * 2 + side;
              if (k >= model.seated) continue;
              const look = lookFor(model.lookSeed, 100 + k);
              const pose = 4 + (Math.floor(tick / 3) + look.phase) % 2;
              person(look, pose, tx + side * 16, ty + 18, SEAT_ROWS);
            }
            spr(table, tx, ty);
          },
        });
      }
      for (let i = 0; i < model.queue; i++) {
        const look = lookFor(model.lookSeed, i);
        const feet = QUEUE_FEET + (i % 2) * 4;
        const x = QUEUE_X + i * QUEUE_STEP;
        actors.push({
          feet,
          draw: () => {
            const idle = 4 + (Math.floor(tick / 3) + look.phase) % 2;
            person(look, idle, x, feet);
          },
        });
      }
      const tail = Math.max(Math.round(w * 0.4), QUEUE_X + model.queue * QUEUE_STEP);
      for (let i = 0; i < model.walkAways; i++) {
        const look = lookFor(model.lookSeed, 200 + i);
        const span = w - tail + 16;
        const x = tail + ((tick + look.phase * 7 + i * 19) % span);
        actors.push({
          feet: WALKAWAY_FEET,
          draw: () => {
            person(look, tick % 4, x, WALKAWAY_FEET);
            fill('k', x + 7, WALKAWAY_FEET - 32, 2, 4);
            fill('k', x + 7, WALKAWAY_FEET - 27, 2, 2);
          },
        });
      }
      for (let i = 0; i < model.passersby; i++) {
        const look = lookFor(model.lookSeed, 300 + i);
        const dir = i % 2 === 0 ? -1 : 1;
        const span = w + 32;
        const pos = (((tick * dir + look.phase * 13 + i * 41) % span) + span) % span;
        const x = pos - 16;
        actors.push({
          feet: PASSERBY_FEET + (i % 2) * 2,
          draw: () => person(look, (tick + look.phase) % 4, x, PASSERBY_FEET + (i % 2) * 2),
        });
      }
      actors.sort((a, b) => a.feet - b.feet);
      for (const a of actors) a.draw();

      if (light.night > 0) {
        ctx.globalAlpha = light.night * 0.5;
        ctx.fillStyle = PALETTE['r'] ?? '#000';
        ctx.fillRect(0, 0, w, SCENE_HEIGHT);
        ctx.globalAlpha = 1;
        fill('x', STALL_X, STALL_Y + 2, 64, 6, light.night * 0.3);
        fill('x', STALL_X + 4, COUNTER_Y - 14, 56, 26, light.night * 0.14);
        lamps(w, light);
      }
      if (light.warm > 0) fill('l', 0, 0, w, SCENE_HEIGHT, light.warm * 0.16);
    },
  };
}
