import type { Action } from '../../sim';
import type { Decision } from '../decision';
import type { GameModel } from '../game';

export interface PanelProps {
  readonly model: GameModel;
  /** Applies a simulation action; returns false if the simulation refused it. */
  readonly dispatch: (action: Action) => boolean;
  readonly enqueue: (decisions: readonly Decision[]) => void;
}
