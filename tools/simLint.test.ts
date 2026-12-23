import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { lintSimSource, lintSimTree } from './simLint.ts';

const root = resolve(__dirname, '..');
const sim = resolve(root, 'src/sim');
const content = resolve(root, 'src/content');
const lint = (src: string, file = resolve(sim, 'x.ts')) => lintSimSource(file, src, sim, content).map((v) => v.message);

describe('sim lint', () => {
  it('passes the real src/sim tree', () => {
    expect(lintSimTree(root)).toEqual([]);
  });

  it.each([
    ['Math.random()', 'Math.random'],
    ['Math.pow(2, 3)', 'Math.pow'],
    ['Math["exp"](1)', 'Math.exp'],
    ['Math.log(2)', 'Math.log'],
    ['Math.sin(1)', 'Math.sin'],
    ['const m = Math; m.random();', 'Math may only'],
    ['const x = 2 ** 3;', '**'],
    ['let y = 2; y **= 2;', '**='],
    ['const d = new Date();', 'Date'],
    ['const t = Date.now();', 'Date'],
    ['performance.now();', 'performance'],
    ['["b", "a"].sort((a, b) => a.localeCompare(b));', 'localeCompare'],
    ['(5).toLocaleString();', 'toLocaleString'],
    ['new Intl.NumberFormat();', 'Intl'],
    ['localStorage.getItem("k");', 'localStorage'],
    ['window.innerWidth;', 'window'],
    ['fetch("/x");', 'fetch'],
    ['import { h } from "preact";', 'import "preact"'],
    ['import { App } from "../ui/App";', 'import "../ui/App"'],
  ])('blocks %s', (src, fragment) => {
    const messages = lint(src);
    expect(messages.length).toBeGreaterThan(0);
    expect(messages.join('\n')).toContain(fragment);
  });

  it('allows safe code', () => {
    const src = [
      'import { SITUATIONS } from "../content/situations";',
      'import { divRound } from "./intmath";',
      'const o = { date: 1, random: 2 };',
      'const n = Math.imul(3, 4) + Math.floor(1.5) + Math.abs(-1) + o.date + o.random;',
      'interface T { window: number }',
      'type D = { location: string };',
    ].join('\n');
    expect(lint(src)).toEqual([]);
  });

  it('names the file and line', () => {
    const file = resolve(sim, 'bad.ts');
    const [v] = lintSimSource(file, 'const a = 1;\nconst b = Math.random();', sim, content);
    expect(v?.file).toBe(file);
    expect(v?.line).toBe(2);
  });
});
