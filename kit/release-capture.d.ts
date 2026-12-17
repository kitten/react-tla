// Minimal structural surface for a reducer capture without @types/react.
export interface ReleaseReact {
  version: string;
  createElement(type: string | Function, props?: object | null, ...children: unknown[]): unknown;
  useReducer<S, A>(reducer: (state: S, action: A) => S, initial: S): [S, (action: A) => void];
  useState<S>(initial: S | (() => S)): [S, (action: S | ((state: S) => S)) => void];
  useEffect(effect: () => void | (() => void), dependencies?: readonly unknown[]): void;
}

export type HostChild =
  | { type: string; props: Readonly<Record<string, unknown>>; children: readonly HostChild[]; hidden?: boolean }
  | { text: string; hidden?: boolean };

export interface CaptureSteps {
  dispatch(priority: 'sync' | 'default' | 'transition', run: () => void): void;
  yield(): void;
  flush(): void;
  drain(): void;
}

export interface CaptureOptions<Fields extends Record<string, unknown>> {
  mode?: 'production' | 'development';
  maxRounds?: number;
  component(react: ReleaseReact): unknown;
  read(children: readonly HostChild[]): Fields;
  steps?(steps: CaptureSteps): void;
}

type Frozen<T> = { readonly [K in keyof T]: Frozen<T[K]> };

export function isCapturedRows(rows: unknown): boolean;

export function captureReleaseTrace<Fields extends Record<string, unknown>>(options: CaptureOptions<Fields>): {
  rows: readonly Frozen<Omit<Fields, 'kind'> & { kind: 'frame' | 'drained' }>[];
  reactVersion: string;
};
