import { SPRITES } from '../art/registry';
import { blitSprite, drawSheet } from './spriteSheet';

const root = document.getElementById('sheet');
if (!root) throw new Error('missing #sheet');
const sheet = drawSheet(SPRITES);

for (const s of SPRITES) {
  const fig = document.createElement('figure');
  fig.dataset['sprite'] = s.name;
  fig.setAttribute('aria-label', `${s.name} ${s.width}x${s.height}`);
  const scales = document.createElement('div');
  scales.className = 'scales';
  for (const scale of [1, 4]) {
    const c = document.createElement('canvas');
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', `${s.name} at ${scale}x`);
    blitSprite(sheet, s.name, c, scale);
    scales.append(c);
  }
  const cap = document.createElement('figcaption');
  cap.textContent = `${s.name} (${s.width} × ${s.height})`;
  fig.append(scales, cap);
  root.append(fig);
}
