import { loadReact as load } from '../harness/adapter/load-react.mjs';

// The release packages choose their build at first require. Never switch a cached
// React instance between modes or give the caller access to source instrumentation.
export function loadReact(source, mode, hostConfig, options = {}) {
  if (source !== 'release') throw new Error('loadReact requires source "release".');
  const active = process.env.NODE_ENV === 'production' ? 'production' : 'development';
  if (mode !== active)
    throw new Error(`Start a fresh process with NODE_ENV=${mode} before loading React.`);
  if (typeof hostConfig !== 'function') throw new TypeError('Supply a host configuration factory.');
  if (
    Object.keys(options).some(key => key !== 'bind') ||
    (options.bind !== undefined && typeof options.bind !== 'function')
  )
    throw new TypeError('Only a bind(factory, config) function is supported.');
  return load(source, mode, hostConfig, { bind: options.bind });
}
