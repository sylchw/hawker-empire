import { runFixedGames } from './fixedGames';

(globalThis as unknown as { hawkerDeterminism: typeof runFixedGames }).hawkerDeterminism = runFixedGames;
