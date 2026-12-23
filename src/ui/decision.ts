export interface DecisionChoice {
  readonly id: string;
  readonly label: string;
  /** Second line on the button, in plain words. */
  readonly detail?: string;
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
  /** Set on a trick pick. */
  readonly trick?: true;
  readonly note?: { readonly heading: string; readonly text: string };
}
