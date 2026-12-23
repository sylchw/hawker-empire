export interface DecisionChoice {
  readonly id: string;
  readonly label: string;
}

export interface Decision {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly choices: readonly DecisionChoice[];
  /** Set when answering sends a choose action to the simulation. */
  readonly eventId?: string;
  /** Set on a Lunch Rush offer. */
  readonly rush?: true;
  readonly note?: { readonly heading: string; readonly text: string };
}
