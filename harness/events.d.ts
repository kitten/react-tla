import '2g';

declare module '2g' {
  interface EventRegistry {
    'host:commit-start': { seq: number };
    'host:commit-end': { seq: number; childCount: number };
    'react:update-scheduled': { seq: number; lane: number };
    'react:render-start': { seq: number; lanes: number; forceSync: boolean };
    'react:commit': { seq: number; lanes: number; updatedLanes: number };
    'react:root-updated': { seq: number; updateLane: number };
    'react:root': { seq: number; pendingLanes: number; suspendedLanes: number; pingedLanes: number };
    'react:profile': { seq: number; marker: string; lanes: number };
  }
}
