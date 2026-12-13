import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../../', import.meta.url);
const reconciler = new URL('.react/source/build/node_modules/react-reconciler/cjs/', root);
const scheduler = new URL('.react/source/build/node_modules/scheduler/cjs/', root);
const modes = ['development', 'production'];

function plant(sourceDir, name, find, replace, directory, extension = 'js', buildModes = modes) {
  const output = new URL(directory, root);
  mkdirSync(output, { recursive: true });
  return buildModes.map((mode) => {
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

export function makeNoopMutants() {
  return plant(
    reconciler, 'react-reconciler',
    /(replaceContainerChildren,\s*flags,\s*)current(\s*\)|,)|\breplaceContainerChildren\(flags, current\)/g,
    (match, prefix, suffix) => prefix ? prefix + 'current.slice(0, 1)' + suffix
      : 'replaceContainerChildren(flags, current.slice(0, 1))',
    '.react/mutants/noop-publish-child-set-prefix/',
  );
}

export function makeLeafMutants() {
  return {
    'child-reconcile-skip-moves': plant(
      reconciler, 'react-reconciler',
      /(newIndex < lastPlacedIndex\s*\? )\(\(newFiber.flags \|= 2\), lastPlacedIndex\)/g,
      '$1lastPlacedIndex',
      '.react/mutants/child-reconcile-skip-moves/',
    ),
    'strict-mode-skip-second-call': plant(
      reconciler, 'react-reconciler',
      /if \(nextRenderLanes\) \{\s*setIsStrictModeForDevtools\(!0\);/g,
      'if (false) { setIsStrictModeForDevtools(!0);',
      '.react/mutants/strict-mode-skip-second-call/', 'js', ['development'],
    ),
    'strict-mode-skip-passive-cleanup': plant(
      reconciler, 'react-reconciler',
      /(function doubleInvokeEffectsOnFiber\(root, fiber\) \{[^}]*?)disconnectPassiveEffect\(fiber, !1\)/g,
      '$1void fiber',
      '.react/mutants/strict-mode-skip-passive-cleanup/', 'js', ['development'],
    ),
    'error-boundaries-skip-class-capture': plant(
      reconciler, 'react-reconciler',
      /0 === \(sourceFiber\.flags & 128\) &&/g,
      '-1 === (sourceFiber.flags & 128) &&',
      '.react/mutants/error-boundaries-skip-class-capture/',
    ),
    'activity-render-hidden-in-foreground': plant(
      reconciler, 'react-reconciler',
      /if \(0 !== \(renderLanes & 536870912\)\)/g,
      'if (true)',
      '.react/mutants/activity-render-hidden-in-foreground/',
    ),
    'transitions-settle-before-group-drains': plant(
      reconciler, 'react-reconciler',
      /0 === --currentEntangledPendingCount/g,
      '1 >= --currentEntangledPendingCount',
      '.react/mutants/transitions-settle-before-group-drains/',
    ),
    'suspense-drop-boundary-listener': plant(
      reconciler, 'react-reconciler',
      /attachContextPreservingListener\(wakeable, retry\);/g,
      'void retry;',
      '.react/mutants/suspense-drop-boundary-listener/',
    ),
    'external-store-skip-review': plant(
      reconciler, 'react-reconciler',
      /!isRenderConsistentWithExternalStores\(forceSync\)/g,
      'false',
      '.react/mutants/external-store-skip-review/',
    ),
    lanes: plant(
      reconciler, 'react-reconciler',
      'nextTransitionUpdateLane <<= 1',
      'nextTransitionUpdateLane',
      '.react/mutants/lanes/',
    ),
    'lanes-drop-deferred': plant(
      reconciler, 'react-reconciler',
      /(noLongerPendingLanes = previouslyPendingLanes & ~remainingLanes;\s*)root\.pendingLanes = remainingLanes;/g,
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
    // RR8-M1: the sync pass after a commit cancels the task of a gesture it renders.
    'schedule-sync-gesture-cancels-task': plant(
      reconciler, 'react-reconciler',
      /(64 !== (?:nextLanes|JSCompiler_inline_result)\) \|\|\s*checkIfRootIsPrerendering\(root, (nextLanes|JSCompiler_inline_result)\) \|\|\s*\(\(didPerformSomeWork = !0\),)/g,
      (_, prefix, lanes) => prefix + ` 64 === ${lanes} && null !== root.callbackNode && (cancelCallback$1(root.callbackNode), (root.callbackNode = null), (root.callbackPriority = 0)),`,
      '.react/mutants/schedule-sync-gesture-cancels-task/',
    ),
    // RR8-M2: an idle stale callback reschedules itself instead of being consumed.
    'schedule-keep-idle-detached-callback': plant(
      reconciler, 'react-reconciler',
      /(function performWorkOnRootViaSchedulerTask\(root, didTimeout\) \{[\s\S]*?)if \(0 === workInProgressRootRenderLanes\$jscomp\$0\) return null;/g,
      (_, prefix) => prefix + 'if (0 === workInProgressRootRenderLanes$jscomp$0) return null !== root.callbackNode || root.rtlaKept ? null : ((root.rtlaKept = !0), scheduleCallback$3(NormalPriority$1, performWorkOnRootViaSchedulerTask.bind(null, root)), null); root.rtlaKept = !1;',
      '.react/mutants/schedule-keep-idle-detached-callback/',
    ),
    // RR8-M3: a stale callback continues after its root got a new task.
    'schedule-detached-continues-after-reschedule': plant(
      reconciler, 'react-reconciler',
      /(function performWorkOnRootViaSchedulerTask\(root, didTimeout\) \{[\s\S]*?return null != root\.callbackNode &&\s*)root\.callbackNode === originalCallbackNode/g,
      (_, prefix) => prefix + '(root.callbackNode === originalCallbackNode || null === originalCallbackNode)',
      '.react/mutants/schedule-detached-continues-after-reschedule/',
    ),
    // RR8-m1: default work interrupts a transition render in progress.
    'schedule-default-interrupts-transition': plant(
      reconciler, 'react-reconciler',
      /(suspendedLanes >= rootHasPendingCommit \|\|\s*)\(32 === suspendedLanes && 0 !== \(rootHasPendingCommit & 4194048\)\)/g,
      '$1!1',
      '.react/mutants/schedule-default-interrupts-transition/',
    ),
    // RR9-M4a: an update puts its root at the head of the schedule list.
    'schedule-prepend-root': plant(
      reconciler, 'react-reconciler',
      '(lastScheduledRoot = lastScheduledRoot.next = root)',
      '((root.next = firstScheduledRoot), (firstScheduledRoot = root))',
      '.react/mutants/schedule-prepend-root/',
    ),
    // R-039: a callback that is not the root's live task exits at once.
    'schedule-stale-task-exits': plant(
      reconciler, 'react-reconciler',
      /(function performWorkOnRootViaSchedulerTask\(root, didTimeout\) \{[\s\S]*?var originalCallbackNode = root\.callbackNode;)/g,
      (_, prefix) => prefix + ' if (null === originalCallbackNode || null != originalCallbackNode.callback) return null;',
      '.react/mutants/schedule-stale-task-exits/',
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
