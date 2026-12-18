import manifest from './package.json' with { type: 'json' };

// The exact host peers are part of the release observation, even in an installed consumer.
export const releasePins = Object.freeze({ ...manifest.dependencies, ...manifest.peerDependencies });
