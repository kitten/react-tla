import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const [file, mutant] = process.argv.slice(2);
let source = readFileSync(file, 'utf8');
if (mutant === 'reject-matching-hydration-text') {
  const find = '  return hydrateText(textInstance, text, parentInstanceProps);';
  assert.equal(source.split(find).length, 2);
  source = source.replace(find, '  return false;');
} else if (mutant === 'keep-singleton-binding-on-release') {
  const find = '  detachDeletedInstance(instance);\n}\n\nfunction clearSingletonPreambleContribution';
  assert.equal(source.split(find).length, 2);
  source = source.replace(find, find.replace('  detachDeletedInstance(instance);\n', ''));
} else if (mutant === 'drop-resource-acquire-count') {
  const find = '  resource.count++;';
  assert.equal(source.split(find).length, 2);
  source = source.replace(find, '');
} else if (mutant) {
  assert.equal(mutant, 'reveal-keeps-text-empty');
  const find = '  textInstance.nodeValue = text;';
  assert.equal(source.split(find).length, 2);
  source = source.replace(find, "  textInstance.nodeValue = '';");
}
const resources = new Set([
  'getResource', 'acquireResource', 'releaseResource', 'createHoistableInstance',
  'mountHoistable', 'unmountHoistable', 'getHoistableRoot', 'prepareToCommitHoistables',
  'isHostHoistableType', 'mayResourceSuspendCommit', 'preloadResource',
  'startSuspendingCommit', 'suspendResource', 'waitForCommitToBeReady',
]);
const singletons = new Set([
  'isHostSingletonType', 'isSingletonScope', 'resolveSingletonInstance',
  'acquireSingletonInstance', 'releaseSingletonInstance',
]);
const hydration = new Set([
  'getFirstHydratableChildWithinContainer', 'getFirstHydratableChild',
  'getNextHydratableSibling', 'getFirstHydratableChildWithinSuspenseInstance',
  'getNextHydratableInstanceAfterSuspenseInstance', 'canHydrateInstance',
  'canHydrateTextInstance', 'canHydrateSuspenseInstance', 'hydrateInstance',
  'hydrateTextInstance', 'hydrateSuspenseInstance', 'commitHydratedInstance',
  'commitHydratedContainer', 'commitHydratedSuspenseInstance',
  'clearSuspenseBoundary', 'clearSuspenseBoundaryFromContainer',
  'getFirstHydratableChildWithinActivityInstance', 'getNextHydratableInstanceAfterActivityInstance',
  'canHydrateActivityInstance', 'hydrateActivityInstance', 'commitHydratedActivityInstance',
  'clearActivityBoundary', 'clearActivityBoundaryFromContainer',
  'getFirstHydratableChildWithinSingleton', 'getNextHydratableSiblingAfterSingleton',
  'canHydrateFormStateMarker',
]);
for (const name of [...hydration, ...resources, ...singletons,
  'createInstance', 'createTextInstance', 'appendInitialChild', 'finalizeInitialChildren',
  'prepareForCommit', 'resetAfterCommit', 'appendChild', 'appendChildToContainer',
  'insertBefore', 'insertInContainerBefore', 'removeChild', 'removeChildFromContainer',
  'clearContainer', 'commitUpdate', 'commitTextUpdate', 'resetTextContent',
  'hideInstance', 'hideTextInstance', 'unhideInstance', 'unhideTextInstance',
  'commitMount', 'detachDeletedInstance',
]) {
  if (name === 'detachDeletedInstance') {
    source = source.replace('  detachDeletedInstance,', '  detachDeletedInstance as original_detachDeletedInstance,');
    source = source.replace('export {detachDeletedInstance};', '');
  } else {
    const signature = new RegExp('export function ' + name + '(?=\\(|<)');
    assert.match(source, signature);
    source = source.replace(signature, 'function original_' + name);
  }
  source += `
export function ${name}(...args: Array<any>): any {
  const result = original_${name}(...args);
  const observer = globalThis.__rtlaObserveDOMHost;
  if (observer != null && ${!hydration.has(name) && !resources.has(name) && !singletons.has(name)}) {
    observer('${name}', args, result);
  }
  const resourceObserver = globalThis.__rtlaObserveDOMResources;
  if (resourceObserver != null && ${!hydration.has(name)}) {
    resourceObserver('${name}', args, result);
  }
  const hydrationObserver = globalThis.__rtlaObserveDOMHydration;
  if (hydrationObserver != null && ${hydration.has(name) || ['prepareForCommit', 'resetAfterCommit', 'clearContainer', 'removeChildFromContainer', 'removeChild', 'appendChildToContainer', 'appendChild'].includes(name)}) {
    hydrationObserver('${name}', args, result);
  }
  const singletonObserver = globalThis.__rtlaObserveDOMSingletons;
  if (singletonObserver != null && ${singletons.has(name) || ['prepareForCommit', 'resetAfterCommit', 'commitUpdate'].includes(name)}) {
    singletonObserver('${name}', args, result);
  }
  ${name === 'waitForCommitToBeReady' ? `if (resourceObserver != null && result != null) {
    return (commit: () => void) => {
      const cancel = result(() => {
        resourceObserver('ready', args, null);
        commit();
      });
      return () => {
        cancel();
        resourceObserver('cancel', args, null);
      };
    };
  }` : ''}
  return result;
}
`;
}
writeFileSync(file, source);
