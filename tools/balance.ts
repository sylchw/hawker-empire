import { parseArgs } from 'node:util';
import { CENTRES } from '../src/content/centres';
import type { SituationId } from '../src/content/situations';
import { BOTS } from './bots.ts';
import { formatSummary, runBalance } from './balanceRunner.ts';

const { values } = parseArgs({
  options: {
    bot: { type: 'string', default: 'all' },
    games: { type: 'string', default: '1000' },
    months: { type: 'string', default: '24' },
    situation: { type: 'string', default: '2015' },
    centre: { type: 'string' },
    json: { type: 'boolean', default: false },
  },
});

const situation = values.situation as SituationId;
if (!['1965', '1997', '2015'].includes(situation)) throw new Error(`unknown situation ${situation}`);
if (values.centre && !CENTRES.some((c) => c.id === values.centre)) throw new Error(`unknown centre ${values.centre}; choose from ${CENTRES.map((c) => c.id).join(', ')}`);
const names = values.bot === 'all' ? Object.keys(BOTS) : values.bot.split(',');
const summaries = names.map((name) => {
  const bot = BOTS[name];
  if (!bot) throw new Error(`unknown bot ${name}; choose from ${Object.keys(BOTS).join(', ')}`);
  return runBalance(bot, situation, Number(values.games), Number(values.months), 'balance', values.centre);
});
console.log(values.json ? JSON.stringify(summaries, null, 2) : summaries.map(formatSummary).join('\n\n'));
