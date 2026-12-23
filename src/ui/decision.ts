export interface DecisionChoice {
  readonly id: string;
  readonly label: string;
}

export interface Decision {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly choices: readonly DecisionChoice[];
}
