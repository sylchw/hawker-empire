export type RewardSize = 'tick' | 'small' | 'medium' | 'big';

export interface RewardMoment {
  readonly size: RewardSize;
  /** Content text key explaining the reward. */
  readonly reason: string;
  readonly amountCents?: number;
}
