import type { TraceCodec } from './trace-tags.js';

// Structural hooks and element types without a dependency on @types/react.
interface Context<T> { readonly Provider: object; readonly Consumer: object; readonly _value?: T }
type Start = (work: () => void | Promise<void>) => void;
export interface ReleaseReact {
  version: string;
  Suspense: symbol;
  StrictMode: symbol;
  Activity: symbol;
  Component: new (props: any) => {props: any; state: any; setState(value: unknown): void};
  Fragment: symbol;
  ErrorBoundary: Function;
  createContext<T>(initial: T): Context<T>;
  memo<P>(component: (props: P) => unknown, equal?: (a: P, b: P) => boolean): object;
  createElement(type: string | Function | symbol | object, props?: object | null, ...children: unknown[]): unknown;
  useReducer<S, A>(reducer: (state: S, action: A) => S, initial: S): [S, (action: A) => void];
  useReducer<S, A, I>(reducer: (state: S, action: A) => S, arg: I, init: (arg: I) => S): [S, (action: A) => void];
  useState<S>(initial: S | (() => S)): [S, (action: S | ((state: S) => S)) => void];
  useEffect(effect: () => void | (() => void), dependencies?: readonly unknown[]): void;
  useInsertionEffect(effect: () => void | (() => void), dependencies?: readonly unknown[]): void;
  useActionState<S, P>(action: (state: Awaited<S>, payload: P) => S | Promise<S>, initial: Awaited<S>, permalink?: string): [Awaited<S>, (payload: P) => void, boolean];
  useLayoutEffect(effect: () => void | (() => void), dependencies?: readonly unknown[]): void;
  useSyncExternalStore<T>(subscribe: (notify: () => void) => () => void,
    getSnapshot: () => T, getServerSnapshot?: () => T): T;
  useMemo<T>(compute: () => T, dependencies: readonly unknown[]): T;
  useCallback<T extends Function>(fn: T, dependencies: readonly unknown[]): T;
  useId(): string;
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
  input<T>(label: string, run: () => T): T;
  dispatch(priority: 'sync' | 'default' | 'transition', run: () => void): void;
  yield(): void;
  flush(): void;
  drain(): void;
}

export interface AsyncCaptureSteps extends CaptureSteps {
  checkpoint(label: string, turns?: number): Promise<void>;
}

export type CaptureEventKind = 'input' | 'checkpoint' | 'frame' | 'drained' | 'pending' | 'setup' | 'cleanup'
  | 'caught' | 'recoverable' | 'uncaught' | 'terminal' | 'unmount' | 'listeners';
type ErrorEvent = {kind: 'caught' | 'recoverable' | 'uncaught'; input: number; message: string};
export type CaptureEvent = Readonly<{input: number} & (
  | {kind: 'input' | 'setup' | 'cleanup'; label: string}
  | {kind: 'checkpoint'; label: string; turns: number; text: string}
  | {kind: 'frame' | 'drained' | 'pending'; index: number; text: string}
  | ErrorEvent
  | {kind: 'terminal'; errors: readonly Readonly<ErrorEvent & {phase: 'render' | 'teardown'}>[]}
  | {kind: 'unmount'; children: number}
  | {kind: 'listeners'; count: number}
)>;
export interface CaptureRequirements {
  events?: readonly CaptureEvent[];
  requiredEvents?: readonly CaptureEventKind[];
}
export function checkCaptureEvents(
  capture: { rows: readonly unknown[]; events?: readonly CaptureEvent[] },
  requiredEvents: readonly CaptureEventKind[],
): {pass: true} | {pass: false; reason: string};

export interface CaptureOptions<Fields extends Record<string, unknown> = {}> {
  source?: 'main' | 'release';
  mode?: 'production' | 'development';
  maxRounds?: number;
  strict?: boolean;
  artifact?: string;
  captureEvents?: readonly CaptureEventKind[];
  listenerCount?(): number;
  observe?(event: {kind: string; input: number; message?: string; label?: string; index?: number; text?: string}): void;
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
  events?: readonly CaptureEvent[];
  codec: TraceCodec;
}
export function isCapturedRows(rows: unknown): boolean;
export function captureReleaseTrace<Fields extends Record<string, unknown> = {}>(
  options: CaptureOptions<Fields>,
): CaptureResult<Fields>;
type AsyncOptions<Fields extends Record<string, unknown>> = Omit<CaptureOptions<Fields>, 'steps'> & {
  steps?(steps: AsyncCaptureSteps): void | Promise<void>;
};
export function captureReleaseTraceAsync<Fields extends Record<string, unknown> = {}>(
  options: AsyncOptions<Fields> & { allowPending?: false },
): Promise<CaptureResult<Fields>>;
export function captureReleaseTraceAsync<Fields extends Record<string, unknown> = {}>(
  options: AsyncOptions<Fields> & { allowPending: boolean },
): Promise<Omit<CaptureResult<Fields>, 'rows'> & {
  rows: readonly Frozen<Omit<Fields, keyof CaptureRow> & Omit<CaptureRow, 'kind'> & {
    kind: 'frame' | 'drained' | 'pending';
  }>[];
}>;
export function checkHookOrder<P>(options: {
  source?: 'main' | 'release';
  component(react: Omit<ReleaseReact, 'ErrorBoundary'>, input: P): unknown;
  remount?: boolean;
  before: P;
  after: P;
}): { pass: boolean; changed: boolean; hooks: [string[], string[]]; diagnostics: string[]; exceptions: string[]; warnings: string[];
  attempts: {step: number; completed: boolean; hooks: string[]}[]; commits: {step: number; text: string}[] };
