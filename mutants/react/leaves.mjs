import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../../', import.meta.url);
const reconciler = new URL('.react/source/build/node_modules/react-reconciler/cjs/', root);
const scheduler = new URL('.react/source/build/node_modules/scheduler/cjs/', root);
const modes = ['development', 'production'];

function plant(sourceDir, name, find, replace, directory, extension = 'js') {
  const output = new URL(directory, root);
  mkdirSync(output, { recursive: true });
  return modes.map((mode) => {
    const file = `${name}.${mode}.${extension}`;
    const original = readFileSync(new URL(`${name}.${mode}.js`, sourceDir), 'utf8');
    const matches = find instanceof RegExp ? [...original.matchAll(find)].length :
      original.split(find).length - 1;
    if (matches !== 1) {
      throw new Error(`Expected one ${directory} site in ${mode}`);
    }
    const bundle = new URL(file, output);
    writeFileSync(bundle, original.replace(find, replace));
    return { mode, bundle: fileURLToPath(bundle) };
  });
}

export function makeLeafMutants() {
  return {
    lanes: plant(
      reconciler, 'react-reconciler',
      'nextTransitionUpdateLane <<= 1',
      'nextTransitionUpdateLane',
      '.react/mutants/lanes/',
    ),
    'lanes-drop-deferred': plant(
      reconciler, 'react-reconciler',
      /(var previouslyPendingLanes = root\.pendingLanes;\s*)root\.pendingLanes = remainingLanes;/g,
      '$1remainingLanes &= 255; root.pendingLanes = remainingLanes;',
      '.react/mutants/lanes-drop-deferred/',
    ),
    'gesture-flush': plant(
      reconciler, 'react-reconciler',
      /(0 === \((?:nextLanes|JSCompiler_inline_result) & 3\)) &&\s*64 !== (?:nextLanes|JSCompiler_inline_result)/g,
      '$1',
      '.react/mutants/gesture-flush/',
    ),
    'schedule-task-during-gesture-commit': plant(
      reconciler, 'react-reconciler',
      /(function scheduleTaskForRootDuringMicrotask\(root, currentTime\) \{[\s\S]*?\)\) \|\|\s*)null !== root\.cancelPendingCommit/g,
      '$1false',
      '.react/mutants/schedule-task-during-gesture-commit/',
    ),
    'schedule-ignore-gesture-restart': plant(
      reconciler, 'react-reconciler',
      /(function scheduleUpdateOnFiber\(root, fiber, lane\) \{[\s\S]*?\)\) \|\|\s*)null !== root\.cancelPendingCommit/g,
      '$1false',
      '.react/mutants/schedule-ignore-gesture-restart/',
    ),
    'schedule-cancel-detached-task': plant(
      reconciler, 'react-reconciler',
      /(function commitRoot\([\s\S]*?: \(\()root\.callbackNode = null(?=\), \(root\.callbackPriority = 0\)\);)/g,
      (_, prefix) => prefix + 'null !== root.callbackNode && cancelCallback$1(root.callbackNode)), (root.callbackNode = null',
      '.react/mutants/schedule-cancel-detached-task/',
    ),
    'schedule-drop-gesture-callback': plant(
      reconciler, 'react-reconciler',
      /(function performWorkOnRootViaSchedulerTask\(root, didTimeout\) \{[\s\S]*?)if \(0 === workInProgressRootRenderLanes\$jscomp\$0\) return null;/g,
      (_, prefix) => prefix + 'if (0 === workInProgressRootRenderLanes$jscomp$0 || 64 === workInProgressRootRenderLanes$jscomp$0) return null;',
      '.react/mutants/schedule-drop-gesture-callback/',
    ),
    'root-schedule': plant(
      reconciler, 'react-reconciler',
      '0 === (suspendedLanes & 3) ||',
      'true ||',
      '.react/mutants/root-schedule/',
    ),
    'render-phase': plant(
      reconciler, 'react-reconciler',
      '&& !shouldYield()',
      '&& true',
      '.react/mutants/render-phase/',
    ),
    'render-leaf-ignores-yield': plant(
      reconciler, 'react-reconciler',
      '&& !shouldYield()',
      '&& (workInProgress.tag === 5 || !shouldYield())',
      '.react/mutants/render-leaf-ignores-yield/',
    ),
    'schedule-sync-only-selection': plant(
      reconciler, 'react-reconciler',
      'if (0 !== pendingSyncLanes) return pendingSyncLanes;',
      'if (0 !== pendingSyncLanes) return pendingSyncLanes & -pendingSyncLanes;',
      '.react/mutants/schedule-sync-only-selection/',
    ),
    'schedule-gesture-preempts-ordinary': plant(
      reconciler, 'react-reconciler',
      'if (0 !== pendingSyncLanes) return pendingSyncLanes;',
      'if (0 !== (lanes & 64) && 0 === (pendingSyncLanes & 2)) return 64; if (0 !== pendingSyncLanes) return pendingSyncLanes;',
      '.react/mutants/schedule-gesture-preempts-ordinary/',
    ),
    'claimed-sync-only': plant(
      reconciler, 'react-reconciler',
      'clz32(42 | syncTransitionLanes)',
      'clz32(3)',
      '.react/mutants/claimed-sync-only/',
    ),
    'render-restarts': plant(
      reconciler, 'react-reconciler',
      /(function renderRootConcurrent\(root, lanes\) \{[\s\S]*?)(workInProgressRoot !== root \|\|\s*workInProgressRootRenderLanes !== lanes)/g,
      '$1true',
      '.react/mutants/render-restarts/',
    ),
    'commit-eager-passive': plant(
      reconciler, 'react-reconciler',
      '(flushMutationEffects(), flushLayoutEffects(), flushSpawnedWork());',
      '(flushMutationEffects(), flushLayoutEffects(), flushSpawnedWork(), flushPassiveEffects());',
      '.react/mutants/commit-eager-passive/',
    ),
    'commit-passive': plant(
      reconciler, 'react-reconciler',
      /function commitPassiveMountOnFiber\([^)]*\) \{/g,
      '$& return;',
      '.react/mutants/commit-passive/',
    ),
    'commit-phase': plant(
      reconciler, 'react-reconciler',
      'function commitLayoutEffectOnFiber(finishedRoot, current, finishedWork) {',
      'function commitLayoutEffectOnFiber(finishedRoot, current, finishedWork) { return;',
      '.react/mutants/commit-phase/',
    ),
    effects: plant(
      reconciler, 'react-reconciler',
      'function areHookInputsEqual(nextDeps, prevDeps) {',
      'function areHookInputsEqual(nextDeps, prevDeps) { return false;',
      '.react/mutants/effects/',
    ),
    'effects-no-rerun': plant(
      reconciler, 'react-reconciler',
      'function areHookInputsEqual(nextDeps, prevDeps) {',
      'function areHookInputsEqual(nextDeps, prevDeps) { if (null !== prevDeps) return true;',
      '.react/mutants/effects-no-rerun/',
    ),
    'context-no-bailout-propagation': plant(
      reconciler, 'react-reconciler',
      /propagateParentContextChanges\(\s*current,\s*workInProgress,\s*renderLanes,\s*!1\s*\),(?=\s*0 === \(renderLanes & workInProgress\.childLanes\))/g,
      '',
      '.react/mutants/context-no-bailout-propagation/',
    ),
    'context-no-pop': plant(
      reconciler, 'react-reconciler',
      /(\? \(\(context\._currentValue = )currentValue(?=\),\s*\(currentValue = rendererCursorDEV.current\))|(\? \(context\._currentValue = )currentValue(?=\)\s*:\s*\(context\._currentValue2 = currentValue\);\s*pop\(valueCursor\);)/g,
      (_match, dev, prod) => (dev ?? prod) + 'context._currentValue',
      '.react/mutants/context-no-pop/',
    ),
    refs: plant(
      reconciler, 'react-reconciler',
      'else ref.current = null',
      'else ref.current = ref.current',
      '.react/mutants/refs/',
    ),
    scheduler: plant(
      scheduler, 'scheduler-unstable_mock',
      '!(currentTask.expirationTime > initialTime) ||',
      'false ||',
      '.react/mutants/scheduler/',
      'cjs',
    ),
  };
}
