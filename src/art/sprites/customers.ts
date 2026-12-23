import type { SpriteDef } from '../types';

const SKINS = ['j', 'w', 'h'] as const;
const BLANK = '.'.repeat(16);

const HEAD = [
  BLANK,
  '.....aaaaaa.....',
  '....ajjjjjja....',
  '....ajjjjjja....',
  '....ajajjaja....',
  '....ajjjjjja....',
  '....ajjaajja....',
  '.....ajjjja.....',
  '......ajja......',
];

const LEGS_NEUTRAL = [
  '....ajjjjjja....',
  '....ajjjjjja....',
  '....ajjaajja....',
  '....ajjaajja....',
  '....ajjaajja....',
  '....ajjaajja....',
  '...aaaa..aaaa...',
  BLANK,
];

const LEGS_STRIDE = [
  '....ajjjjjja....',
  '....ajjjjjja....',
  '....ajjaajja....',
  '...ajja..ajja...',
  '...ajja..ajja...',
  '..ajja....ajja..',
  '..aaaa....aaaa..',
  BLANK,
];

interface Pose {
  readonly id: string;
  readonly legs: readonly string[];
  readonly left: number;
  readonly right: number;
}

const POSES: readonly Pose[] = [
  { id: 'walk-0', legs: LEGS_STRIDE, left: 13, right: 15 },
  { id: 'walk-1', legs: LEGS_NEUTRAL, left: 14, right: 14 },
  { id: 'walk-2', legs: LEGS_STRIDE, left: 15, right: 13 },
  { id: 'walk-3', legs: LEGS_NEUTRAL, left: 14, right: 14 },
  { id: 'idle-0', legs: LEGS_NEUTRAL, left: 14, right: 14 },
  { id: 'idle-1', legs: LEGS_NEUTRAL, left: 14, right: 15 },
];

function body(name: string, skin: string, pose: Pose): SpriteDef {
  const m: string[][] = [...HEAD, ...Array.from({ length: 7 }, () => '...ajjjjjjjja...'), ...pose.legs].map((r) => [...r]);
  const set = (x: number, y: number, c: string) => {
    const row = m[y];
    if (row) row[x] = c;
  };
  const arm = (x0: number, h: number) => {
    for (let y = 10; y <= h; y++) {
      set(x0, y, 'a');
      set(x0 + 1, y, 'j');
      set(x0 + 2, y, 'j');
    }
    for (let x = x0; x < x0 + 3; x++) set(x, h + 1, 'a');
  };
  arm(0, pose.left);
  arm(13, pose.right);
  const rows = m.map((r) => r.join('').replaceAll('j', skin));
  return { name, width: 16, height: 24, rows };
}

const TOP = [
  'aTTaTTTTTTTTaTTa',
  'aTTaTTTTTTTTaTTa',
  'aTTaTTUUUUTTaTTa',
  '...aTTTTTTTTa...',
  '...aTTTTTTTTa...',
  '...aTTTTTTTTa...',
  '...aaaaaaaaaa...',
];
const TOPS: readonly (readonly [string, string])[] = [['k', 'x'], ['s', 'f'], ['m', 'x'], ['l', 'e']];

function top(i: number): SpriteDef {
  const [t, u] = TOPS[i] ?? ['k', 'x'];
  const rows = [...Array.from({ length: 9 }, () => BLANK), ...TOP.map((r) => r.replaceAll('T', t).replaceAll('U', u)), ...Array.from({ length: 8 }, () => BLANK)];
  return { name: `cust-top-${i}`, width: 16, height: 24, rows };
}

const HAIR: readonly (readonly string[])[] = [
  ['.....gggggg.....', '....agggggga....', '....agggggga....', '....agjjjjga....'],
  ['.....bbbbbb.....', '....abbbbbba....', '....abbbbbba....', '....abjjjjba....', '....ab....ba....', '....ab....ba....', '....ab....ba....'],
  ['.....dddddd.....', '....adddddda....', '....adddddda....'],
  ['.....kkkkkk.....', '....akkkkkka....', '...akkkkkkkka...', '....ajjjjjja....'],
];

function hair(i: number): SpriteDef {
  const part = HAIR[i] ?? [];
  const rows = [...part, ...Array.from({ length: 24 - part.length }, () => BLANK)];
  return { name: `cust-hair-${i}`, width: 16, height: 24, rows };
}

const BOTTOMS: readonly (readonly string[])[] = [
  ['....assssssa....', '....assssssa....', '....assaassa....'],
  ['....aiiiiiia....', '....aiiiiiia....', '....aiiaaiia....'],
  ['....auuuuuua....', '...auuuuuuuua...', '...aaaaaaaaaa...'],
];

function bottom(i: number): SpriteDef {
  const part = BOTTOMS[i] ?? [];
  const rows = [...Array.from({ length: 16 }, () => BLANK), ...part, ...Array.from({ length: 5 }, () => BLANK)];
  return { name: `cust-bottom-${i}`, width: 16, height: 24, rows };
}

export const customerSprites: readonly SpriteDef[] = [
  ...SKINS.flatMap((skin, s) => POSES.map((p) => body(`cust-body-${s}-${p.id}`, skin, p))),
  ...TOPS.map((_, i) => top(i)),
  ...HAIR.map((_, i) => hair(i)),
  ...BOTTOMS.map((_, i) => bottom(i)),
];
