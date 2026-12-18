export type Payload = string | boolean | number | null;
export interface SuspenseOutcome {
  outcome: 'fulfilled' | 'rejected';
  expected: Payload;
  view: string;
  payload: Payload;
  boundary: boolean;
}
export function replaySuspenseOutcomes(observations: readonly SuspenseOutcome[]): Promise<
  | {pass: true; rule: '0446#b1'; checked: number}
  | {pass: false; rule: '0446#b1'; index: number; finding: string}
>;
