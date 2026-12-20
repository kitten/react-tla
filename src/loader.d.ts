/** Use the same process mode for React, the reconciler and the scheduler mock. */
export type ReleaseReact = Omit<import('../kit/release-capture.js').ReleaseReact, 'ErrorBoundary'>;
export interface ReleaseScheduler {
  unstable_flushAllWithoutAsserting(): boolean;
  unstable_flushNumberOfYields(count: number): void;
  unstable_clearLog(): unknown[];
  readonly [api: string]: unknown;
}
export type ReleaseConstants = Readonly<Record<string, number>>;
export interface ReleaseBuild<R> {
  react: ReleaseReact;
  scheduler: ReleaseScheduler;
  constants: ReleaseConstants;
  reconciler: R;
}
export function loadReact<C extends object>(
  source: 'release',
  mode: 'development' | 'production',
  hostConfig: (react: ReleaseReact, constants: ReleaseConstants) => C,
): ReleaseBuild<Record<string, unknown>>;
export function loadReact<C extends object, R>(
  source: 'release',
  mode: 'development' | 'production',
  hostConfig: (react: ReleaseReact, constants: ReleaseConstants) => C,
  options: { bind: (factory: (config: C) => Record<string, unknown>, config: C) => R },
): ReleaseBuild<R>;
