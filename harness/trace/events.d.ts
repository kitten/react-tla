import '2g';

declare module '2g' {
  interface EventRegistry {
    'host:commit-start': { seq: number };
    'host:commit-end': { seq: number; childCount: number };
    'host:commit-phase': { seq: number; phase: string };
    'host:queue-case': { seq: number; index: number };
    'host:queue-request': { seq: number; id: number; label: number; priority: string; kind: string };
    'host:queue-adjustment': { seq: number; id: number; label: number };
    'host:queue-run': { seq: number };
    'host:queue-yield': { seq: number };
    'host:queue-drain': { seq: number; value: string };
    'host:queue-publication': { seq: number; value: string };
    'host:suspense': { seq: number; step: string; op: string; payload: string };
    'react:transitions-join': { seq: number; step: string; count: number; lane: number };
    'react:transitions-settle': { seq: number; step: string; count: number; lane: number };
    'host:transitions': { seq: number; step: string; op: string; payload: string };
    'host:effects-refs': { seq: number; payload: string };
    'host:strict-mode': { seq: number; step: string; op: string; payload: string };
    'host:reconciler': { seq: number; step: number; op: string; data: string };
    'host:child-reconcile': { seq: number; step: number; op: string; payload: string };
    'host:error-boundaries': { seq: number; step: string; op: string; payload: string };
    'host:activity': { seq: number; step: string; op: string; payload: string };
    'react:suspense-throw': { seq: number; step: string; id: string };
    'react:suspense-listen': { seq: number; step: string; id: string; lanes: number };
    'react:suspense-ping': { seq: number; step: string; id: string };
    'react:suspense-retry': { seq: number; step: string; id: string };
    'host:external-store': { seq: number; step: string; op: string; payload: string };
    'react:store-consistency': { seq: number };
    'react:store-snapshot-check': { seq: number; value: number };
    'react:store-consistency-sample': { seq: number; before: number; current: number };
    'react:queue-render': { seq: number; classes: number; base: string; queued: string };
    'react:update-scheduled': { seq: number; lane: number };
    'react:render-start': { seq: number; lanes: number; forceSync: boolean };
    'react:child-placement': { seq: number; key: string; index: number; old: number; place: boolean };
    'react:commit': { seq: number; lanes: number; updatedLanes: number };
    'react:root-updated': { seq: number; updateLane: number };
    'react:root': { seq: number; pendingLanes: number; suspendedLanes: number; pingedLanes: number };
    'react:profile': { seq: number; marker: string; lanes: number };
  }
}
