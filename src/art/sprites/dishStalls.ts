import type { SpriteDef } from '../types';
import { chickenRiceStall } from './chickenRiceStall';

/** Awning rows in the stall sprite that carry the dish's colours. */
const AWNING_ROWS = [2, 23] as const;

/** A dish's stall: the chicken rice stall with its awning in the dish's colours. */
function stall(name: string, main: string, stripe: string): SpriteDef {
  const rows = chickenRiceStall.rows.map((row, i) =>
    i >= AWNING_ROWS[0] && i <= AWNING_ROWS[1] ? row.replace(/k/g, main).replace(/x/g, stripe) : row,
  );
  return { ...chickenRiceStall, name, rows };
}

export const dishStalls: readonly SpriteDef[] = [
  stall('hokkien-mee-stall', 'm', 'x'),
  stall('laksa-stall', 'l', 'f'),
  stall('bak-chor-mee-stall', 'u', 'x'),
  stall('roti-prata-stall', 's', 'f'),
  stall('nasi-lemak-stall', 'n', 'e'),
  stall('satay-stall', 'g', 'l'),
  stall('kopi-toast-stall', 'i', 'g'),
];

const PLATE = [
  '.aeeeeeeeeeeeea.',
  'aeeeeeeeeeeeeeea',
  'aeeeeeeeeeeeeeea',
  '.aeeeeeeeeeeeea.',
  '..aaaaaaaaaaaa..',
  '................',
];
const BOWL = [
  '.aeeeeeeeeeeeea.',
  '..aeeeeeeeeeea..',
  '..aeeeeeeeeeea..',
  '...aeeeeeeeea...',
  '....aaaaaaaa....',
  '................',
];
const EMPTY = '................';

/** A 16 × 16 plate: up to ten rows of food sitting on a plate or in a bowl. */
function food(name: string, base: readonly string[], top: readonly string[]): SpriteDef {
  const rows = [...Array.from({ length: 10 - top.length }, () => EMPTY), ...top, ...base];
  return { name, width: 16, height: 16, rows };
}

export const dishPlates: readonly SpriteDef[] = [
  // Hokkien mee: yellow noodles, prawns, and a lime.
  food('rush-hokkienMee-0', PLATE, ['....xxxxxxx.....', '...xxixxxixx....', '..xxxxxxxxxxx...', '.aexxixxxxixxea.']),
  food('rush-hokkienMee-1', PLATE, ['.....ll.ll......', '....lllxxll.....', '..xxxxxxxxxxx...', '.aexxxxxxxxxxea.']),
  food('rush-hokkienMee-2', PLATE, ['..........nn....', '....xxxxxnnn....', '..xxxxxxxxxxx...', '.aexxixxxxxxxea.']),
  // Laksa: orange broth, noodles, cockles.
  food('rush-laksa-0', BOWL, ['....n...n.......', '..allllllllla...', '.alllxllllxlla..']),
  food('rush-laksa-1', BOWL, ['......gg........', '..allllgglllla..', '.alllllllllllla.']),
  food('rush-laksa-2', BOWL, ['....ee..ee......', '..alleelleella..', '.alllllllllllla.']),
  // Bak chor mee: noodles, minced pork, mushrooms.
  food('rush-bakChorMee-0', BOWL, ['....hh..hh......', '..axxhhxxhhxa...', '.axxxxxxxxxxxa..']),
  food('rush-bakChorMee-1', BOWL, ['.....gg.........', '..axxggxxkkxa...', '.axxxxxxxxxxxa..']),
  food('rush-bakChorMee-2', BOWL, ['.......nn.......', '..axxxxnnxxxa...', '.axxxxxxxxxxxa..']),
  // Roti prata: flaky bread, curry.
  food('rush-rotiPrata-0', PLATE, ['....iiiiiii.....', '...iixiiixii....', '..iiiiiiiiiii...', '.aeiiiiiiiiiea..']),
  food('rush-rotiPrata-1', PLATE, ['....iiii.lll....', '...iixii.llll...', '..iiiiii..lll...', '.aeiiiiieeeeea..']),
  food('rush-rotiPrata-2', PLATE, ['....iiiiixx.....', '...iiiixxxxi....', '..iiiiiiiiiii...', '.aeiiiiiiiiiea..']),
  // Nasi lemak: rice, egg, peanuts, sambal.
  food('rush-nasiLemak-0', PLATE, ['...eeeee........', '..eeeeeeekll....', '..eeeeeeekkl....', '.aeeeeeeeeeeea..']),
  food('rush-nasiLemak-1', PLATE, ['...eeeee..eee...', '..eeeeee.exxe...', '..eeeeee..eee...', '.aeeeeeeeeeeea..']),
  food('rush-nasiLemak-2', PLATE, ['...eeeee..m.....', '..eeeeee.mmmi...', '..eeeeee..i.i...', '.aeeeeeeeeeeea..']),
  // Satay: skewers, cucumber, peanut sauce.
  food('rush-satay-0', PLATE, ['..hhhhhhhhhhh...', '..ggiggiggigg...', '..hhhhhhhhhhh...', '.aeggiggiggigea.']),
  food('rush-satay-1', PLATE, ['.........nnn....', '..ggiggig.nqn...', '..hhhhhhh.nnn...', '.aeggiggieeeeea.']),
  food('rush-satay-2', PLATE, ['.........ggg....', '..ggiggig.gig...', '..hhhhhhh.ggg...', '.aeggiggieeeeea.']),
  // Kopi and toast: a cup of kopi, kaya toast, soft eggs.
  food('rush-kopiToast-0', PLATE, ['...eeeee........', '...aggga..iiiii.', '...aggga..ixxxi.', '.aeeaaaeeeiiiiia']),
  food('rush-kopiToast-1', PLATE, ['................', '..iiiiii.iiiiii.', '..ixxxxi.ixxxxi.', '.aiiiiiieiiiiiia']),
  food('rush-kopiToast-2', PLATE, ['................', '....eee...eee...', '...exxxe.exxxe..', '.aeeeeeeeeeeeea.']),
];
