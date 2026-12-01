/* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberHooks.js:1304, 1379-1457, 1566, 1631, 3724. */

type Lane = "sync" | "deferred-1";
type QueueLane = Lane | "none";
type Kind = "append" | "identity" | "value";
type Request = { id: number; lane: QueueLane; kind: Kind; adjustments: number[] };
type Update = { id: number; lane: QueueLane; kind: Kind; adjustments: number[]; eager: boolean; eagerState: number[] };
type Pass = { state: number[]; baseState: number[]; baseQueue: Update[]; applied: Set<number> };

type ModelCallLimit = 4;

let nextId = 1;
let pending: Update[] = [];
let curBaseState: number[] = [];
let curBaseQueue: Update[] = [];
let rendering = false;
let wipBaseState: number[] = [];
let wipBaseQueue: Update[] = [];
let wipState: number[] = [];
let wipPhase: Request[] = [];
let markedSkipped = new Set<number>();
let wipApplied = new Set<number>();
let wipIncludedClasses = new Set<Lane>();
let wipVisibleBelow = 1;
let screen: number[] = [];
let lastRenderedState: number[] = [];
let preparedAdjustments: number[] = [];
let calculations = new Set<number[]>();
let history: Request[] = [];
let shown = new Set<number>();
let publication: Request[] = [];

const included = (lane: QueueLane, lanes: Set<Lane>) =>
  lane === "none" || lanes.has(lane);

const apply = (state: number[], id: number, kind: Kind) =>
  kind === "value" ? [id] : kind === "identity" ? state : state.concat([id]);

const replay = (queue: Update[], index: number, lanes: Set<Lane>, pass: Pass): Pass =>
  index >= queue.length
    ? pass
    : replay(queue, index + 1, lanes, !included(queue[index].lane, lanes)
        ? {
            state: pass.state,
            baseState: pass.baseQueue.length === 0 ? pass.state : pass.baseState,
            baseQueue: pass.baseQueue.concat([queue[index]]),
            applied: pass.applied,
          }
        : {
            state: queue[index].eager ? queue[index].eagerState : apply(pass.state, queue[index].id, queue[index].kind),
            baseState: pass.baseState,
            applied: pass.applied.union(new Set<number>([queue[index].id])),
            baseQueue: pass.baseQueue.length === 0 ? pass.baseQueue :
              pass.baseQueue.concat([{ ...queue[index], lane: "none" }]),
          });

export const enqueue = (lane: Lane, kind: Kind, eager: boolean, callLimit: ModelCallLimit) => {
  if (nextId > callLimit) return;
  if (eager && (markedSkipped.size > 0 ||
      curBaseQueue.concat(pending).some((u) => !u.eager || u.kind !== "identity"))) return;
  const request: Request = { id: nextId, lane, kind, adjustments: eager ? preparedAdjustments.filter((id) => !shown.has(id)) : [] };
  pending = pending.concat([{ ...request, eager, eagerState: eager ? apply(lastRenderedState, nextId, kind) : [] }]);
  history = history.concat([request]);
  nextId = nextId + 1;
};

export const beginRender = (lanes: Set<Lane>) => {
  if (rendering || lanes.size === 0) return;
  const queue = curBaseQueue.concat(pending);
  const pass = replay(queue, 0, lanes, { state: curBaseState, baseState: curBaseState, baseQueue: [], applied: new Set<number>() });
  curBaseQueue = queue;
  pending = [];
  wipState = pass.state;
  if (queue.length > 0) {
    lastRenderedState = pass.state;
    preparedAdjustments = pass.state.filter((id) => !history.some((request) => request.id === id));
    calculations = calculations.union(new Set<number[]>([preparedAdjustments].filter((ids) => ids.length > 0)));
  }
  wipBaseState = pass.baseQueue.length === 0 ? pass.state : pass.baseState;
  wipBaseQueue = pass.baseQueue;
  wipPhase = [];
  markedSkipped = markedSkipped.union(new Set<number>(pass.baseQueue.filter((u) => u.lane !== "none").map((u) => u.id)));
  wipApplied = pass.applied;
  wipIncludedClasses = lanes;
  wipVisibleBelow = nextId;
  rendering = true;
};

export const renderPhase = (callLimit: ModelCallLimit) => {
  if (!rendering || nextId > callLimit || nextId !== wipVisibleBelow + wipPhase.length) return;
  wipPhase = wipPhase.concat([{ id: nextId, kind: "append", lane: "none", adjustments: [] }]);
  wipState = wipState.concat([nextId]);
  lastRenderedState = wipState;
  preparedAdjustments = wipState.filter((id) => !history.some((request) => request.id === id));
  calculations = calculations.union(new Set<number[]>([preparedAdjustments].filter((ids) => ids.length > 0)));
  if (wipBaseQueue.length === 0) wipBaseState = wipState;
  nextId = nextId + 1;
};

const visible = (request: Request, bound: number, previouslyShown: Set<number>, lanes: Set<Lane>) =>
  request.id < bound && (previouslyShown.has(request.id) || included(request.lane, lanes));

const foldRequests = (requests: Request[], index: number, result: number[], applied: Set<number>): number[] =>
  index >= requests.length ? result :
    foldRequests(requests, index + 1,
      apply(result.concat(requests[index].adjustments.filter((id) => !applied.has(id))),
        requests[index].id, requests[index].kind),
      applied.union(new Set<number>(requests[index].adjustments.concat([requests[index].id]))));

export const commit = () => {
  if (!rendering) return;
  const selected = history.filter((u) => visible(u, wipVisibleBelow, shown, wipIncludedClasses));
  publication = selected.concat(wipPhase);
  markedSkipped = markedSkipped.difference(wipApplied);
  shown = shown.union(wipApplied);
  if (wipBaseQueue.length === 0) {
    shown = shown.union(new Set<number>(wipPhase.map((u) => u.id)));
    calculations = new Set<number[]>([...calculations]
      .map((ids) => ids.filter((id) => !wipPhase.some((request) => request.id === id)))
      .filter((ids) => ids.length > 0));
    preparedAdjustments = preparedAdjustments.filter((id) => !wipPhase.some((request) => request.id === id));
    history = history.filter((u) => u.id < wipVisibleBelow).concat(wipPhase)
      .concat(history.filter((u) => u.id >= wipVisibleBelow));
  }
  curBaseState = wipBaseState;
  curBaseQueue = wipBaseQueue;
  screen = wipState;
  rendering = false;
};

export const discard = () => {
  if (!rendering) return;
  rendering = false;
};

const equal = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/* @ref LLP 0010#b1 @ref LLP 0010#b2 @invariant INV-UPDATES @source COMMENTED */
export const screenMatchesReference = () => equal(screen, foldRequests(publication, 0, [], new Set<number>()));

/* @ref LLP 0010#b2 @invariant INV-UPDATES @source DERIVED */
export const convergesToInsertionOrder = () =>
  rendering || pending.length > 0 || curBaseQueue.length > 0 || equal(screen, foldRequests(history, 0, [], new Set<number>()));

/* @ref LLP 0010#b2 @invariant INV-UPDATES @source DERIVED */
export const requestsRemainAvailable = () => {
  const queued = curBaseQueue.concat(pending);
  return queued.every((u, index) => index === 0 || queued[index - 1].id < u.id) &&
    history.every((u) => shown.has(u.id) || queued.some((entry) => entry.id === u.id));
};
