import { yearOf } from '../src/sim/calendar';
import { FULL_BOTS } from './fullBots.ts';
import { playM1 } from './m1Bots.ts';

/** Stage reached and the overseas year, per 2015 bot. */
const games = Number(process.argv[2] ?? 200);
for (const bot of FULL_BOTS) {
  const out = Array.from({ length: games }, (_, i) => playM1(bot, `full-${i}`, Number.POSITIVE_INFINITY));
  const stages = [1, 2, 3, 4, 5, 6, 7].map((n) => out.filter((o) => o.topStage === n).length);
  const s7 = out.filter((o) => o.stage7Month !== null).map((o) => yearOf(o.stage7Month!)).sort((a, b) => a - b);
  const by2024 = out.filter((o) => o.stage7Month !== null && yearOf(o.stage7Month) <= 2024).length;
  console.log(`${bot.name.padEnd(13)} top stage ${stages.join('/')} | stage 7 ${Math.round((s7.length * 100) / games)}% median ${s7[Math.floor(s7.length / 2)] ?? '-'} by 2024 ${Math.round((by2024 * 100) / games)}% | survive ${Math.round((out.filter((o) => o.survived).length * 100) / games)}%`);
}
