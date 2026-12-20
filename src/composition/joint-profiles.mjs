// @ref LLP 0458#b1
import { readFileSync } from 'node:fs';
import { readConfig } from '../checker/parse-config.mjs';
import { moduleCode } from '../contracts/module-code.mjs';

function group(directory, actions, premises, observer) {
  return Object.freeze({
    directory,
    actions: Object.freeze(actions.split(' ')),
    premises: Object.freeze(premises.split(' ')),
    observer,
  });
}

export const jointGroups = Object.freeze({
  StoreTransitionTicket: group(
    'l1/suspense-transitions',
    'Start Write Notify Read Suspend Settle Review Discard RetryBlocking Seal Publish Refresh',
    'registeredSamples finiteBlockers explicitSettlement blockingRetry',
    'l0/suspense/observe-attempts',
  ),
  CommitTicket: group(
    'l2/reconciler',
    'Start Resume Begin Mutate Layout Passive Replay Paint',
    'retainedChain singlePhaseSlots explicitService suppliedPaint',
    'l2/reconciler/observe-ticket',
  ),
  HydrationOwnership: group(
    'l0/external-store',
    'Emit Read Recover Subscribe Refresh Dispatch Unmount',
    'singleRegion isolatedRequests transferredReading explicitDisposal',
    'l0/external-store/hydration-ownership',
  ),
  StoreAttempts: group(
    'l0/external-store',
    'Track Inspect Resolve Listen Refresh Deliver Retry Unmount',
    'selectorAdapter selectorEquality notificationDelivery explicitDisposal',
    'l0/external-store/attempts',
  ),
  LifetimeHistory: group(
    'l2/reconciler',
    'Next',
    'normalizedTopology stableIds cachePolicy editionPolicy',
    'l2/reconciler/observe-history',
  ),
  QueueSearch: group(
    'l1/concurrent-updates',
    'Host Clock Network',
    'singleQueue boundedArrivals fairHost fairClock fairNetwork',
    'l0/transitions/observe-action-queue',
  ),
});

// The caller fixes the *actual* configured bound by substitution. A different
// config cannot rebind a free constant. Keep all the model's time properties.
export function jointProfile(name, alternate = false) {
  if (!Object.hasOwn(jointGroups, name)) throw new Error('Unknown joint group: ' + name);
  const group = jointGroups[name];
  const path = group.directory + '/' + name;
  const load = suffix =>
    readFileSync(new URL('../../tree/' + path + suffix, import.meta.url), 'utf8');
  const variables = load('.tla')
    .match(/^VARIABLES\s+(\w+(?:\s*,\s*\w+)*)/m)[1]
    .split(/\s*,\s*/);
  const cfg = load(alternate ? '.alt.cfg' : '.cfg');
  const bound = cfg.match(/^CONSTANT (\w+) = (.+)$/m);
  const properties = [...readConfig(cfg).properties.keys()];
  const entry = /^SPECIFICATION Spec$/m.test(cfg) ? ['Spec'] : ['Init', 'Next'];
  const module = name + 'Consumer';
  const source = [
    '---- MODULE ' + module + ' ----',
    'EXTENDS Naturals, Sequences',
    'VARIABLES ' + variables.join(', '),
    'Joint == INSTANCE ' + name + ' WITH ' + bound[1] + ' <- ' + bound[2],
    ...[...entry, ...properties].map(op => op + ' == Joint!' + op),
    '----',
    '====',
    '',
  ].join('\n');
  return {
    module,
    source,
    config: cfg.replace(/^CONSTANT .*\n/m, ''),
    variables,
    operators: [...new Set([...entry, 'Init', 'Next', ...group.actions, ...properties])],
    premises: group.premises,
    bound: bound[0],
    path,
  };
}

// @ref LLP 0458#b2
// The generated prefix fixes every projection and the checked bound. A
// caller may append observations, but cannot replace the shared binding.
export function jointBinding(module, text) {
  const group = module.replace(/Consumer$/, '');
  if (!Object.hasOwn(jointGroups, group) || module !== group + 'Consumer') return;
  const source = text.replaceAll('\r\n', '\n');
  for (const alternate of [false, true]) {
    const profile = jointProfile(group, alternate);
    const header = profile.source.slice(0, profile.source.indexOf('===='));
    if (!source.startsWith(header)) continue;
    const suffix = source.slice(header.length);
    // The generated separator ends the last projection. Reject attempts
    // to continue it, leaving operator signatures to the TLA parser.
    const extra = moduleCode(suffix)
      .replace(/^\s*-{4,}\s*$/gm, '')
      .trimStart();
    if (extra && !/^(?:LOCAL\s+)?[a-zA-Z_]\w*\s*(?:\(|==)/.test(extra)) continue;
    if (
      !source.trimEnd().endsWith('====') ||
      /\b(?:INSTANCE|EXTENDS|MODULE|VARIABLES?|CONSTANTS?|ASSUME|AXIOM)\b/.test(suffix)
    )
      continue;
    return { group, bound: profile.bound, premises: profile.premises, suffix };
  }
}
