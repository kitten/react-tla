// Structural hooks and element types without a dependency on @types/react.
interface Context<T> { readonly Provider: object; readonly Consumer: object; readonly _value?: T }
type Start = (work: () => void | Promise<void>) => void;
export interface ReleaseReact {
  version: string;
  Suspense: symbol;
  StrictMode: symbol;
  Fragment: symbol;
  ErrorBoundary: Function;
  createContext<T>(initial: T): Context<T>;
  memo<P>(component: (props: P) => unknown, equal?: (a: P, b: P) => boolean): object;
  createElement(type: string | Function | symbol | object, props?: object | null, ...children: unknown[]): unknown;
  useReducer<S, A>(reducer: (state: S, action: A) => S, initial: S): [S, (action: A) => void];
  useReducer<S, A, I>(reducer: (state: S, action: A) => S, arg: I, init: (arg: I) => S): [S, (action: A) => void];
  useState<S>(initial: S | (() => S)): [S, (action: S | ((state: S) => S)) => void];
  useEffect(effect: () => void | (() => void), dependencies?: readonly unknown[]): void;
  useLayoutEffect(effect: () => void | (() => void), dependencies?: readonly unknown[]): void;
  useSyncExternalStore<T>(subscribe: (notify: () => void) => () => void,
    getSnapshot: () => T, getServerSnapshot?: () => T): T;
  useMemo<T>(compute: () => T, dependencies: readonly unknown[]): T;
  useCallback<T extends Function>(fn: T, dependencies: readonly unknown[]): T;
  useRef<T>(value: T): { current: T };
  useContext<T>(context: Context<T>): T;
  use<T>(resource: PromiseLike<T> | Context<T>): T;
  useOptimistic<S, A>(state: S, update: (current: S, action: A) => S): [S, (action: A) => void];
  useOptimistic<S>(state: S): [S, (action: S | ((current: S) => S)) => void];
  useDeferredValue<T>(value: T, initialValue?: T): T;
  useTransition(): [boolean, Start];
  startTransition: Start;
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

export interface CaptureOptions<Fields extends Record<string, unknown> = {}> {
  source?: 'main' | 'release';
  mode?: 'production' | 'development';
  maxRounds?: number;
  strict?: boolean;
  onReplayGap?(): void;
  onCaughtError?(error: unknown): void;
  snapshotToken?(snapshot: unknown): string | number | boolean;
  component(react: ReleaseReact): unknown;
  read?(children: readonly HostChild[]): Fields;
  steps?(steps: CaptureSteps): void;
}

type Frozen<T> = { readonly [K in keyof T]: Frozen<T[K]> };
export interface CaptureRow {
  kind: 'frame' | 'drained';
  snapshots: readonly unknown[];
  snapshot: unknown;
  text: string;
  gap: readonly unknown[];
  gapTrace?: readonly (readonly [string, unknown])[];
}
export interface CaptureResult<Fields extends Record<string, unknown> = {}> {
  rows: readonly Frozen<Omit<Fields, keyof CaptureRow> & CaptureRow>[];
  reactVersion: string;
}
export function isCapturedRows(rows: unknown): boolean;
export function captureReleaseTrace<Fields extends Record<string, unknown> = {}>(
  options: CaptureOptions<Fields>,
): CaptureResult<Fields>;
export function captureReleaseTraceAsync<Fields extends Record<string, unknown> = {}>(
  options: CaptureOptions<Fields> & { allowPending?: false },
): Promise<CaptureResult<Fields>>;
export function captureReleaseTraceAsync<Fields extends Record<string, unknown> = {}>(
  options: CaptureOptions<Fields> & { allowPending: boolean },
): Promise<{
  rows: readonly Frozen<Omit<Fields, keyof CaptureRow> & Omit<CaptureRow, 'kind'> & {
    kind: 'frame' | 'drained' | 'pending';
  }>[];
  reactVersion: string;
}>;
export function checkHookOrder<P>(options: {
  source?: 'main' | 'release';
  component(react: Omit<ReleaseReact, 'ErrorBoundary'>, input: P): unknown;
  before: P;
  after: P;
}): { pass: boolean; changed: boolean; hooks: [string[], string[]]; diagnostics: string[]; warnings: string[] };
