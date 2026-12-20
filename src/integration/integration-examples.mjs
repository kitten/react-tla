const parent = String.raw`D_live /\ D_currentTarget = "" /\ D_queue = <<"parent">> /\ D!Wrappers[D_index].phase = "bubble"`;
const end = String.raw`~D_live /\ (D_index = Len(D!Wrappers) \/ D_nativeStop # 0)`;
const gestureFlight = {
  models: {
    D: 'DOMDispatch.alt.cfg',
    P: 'DOMEventPriority',
    R: 'RootScheduleContract',
    F: 'FlightSuspenseBridge',
  },
  state: { late: 'FALSE', hadFallback: 'FALSE' },
  steps: {
    Dispatch: { when: '~(' + parent + ')', advance: { D: true } },
    Click: {
      enabledWhen: parent,
      when: parent,
      advance: {
        D: 'D!Invoke',
        P: 'P!Admit("click", "none")',
        R: "R!Update(R_order[1], P_observations'[1].class, FALSE)",
      },
    },
    Gesture: {
      when: end + ' /\\ R_steps = 1',
      advance: { R: 'R!Update(R_order[1], "gesture", FALSE)' },
    },
    Checkpoint: {
      when: end + ' /\\ P_pending # {}',
      advance: { P: 'P!Checkpoint', R: 'R!RunMicrotask', F: 'F!ReadRoot' },
    },
    Arrive: {
      set: { late: 'F_client.reads # {}', hadFallback: 'F_visible.view = "fallback"' },
      when: 'F_client.rows[0].kind = "none" /\\ (D_index = 0 \\/ (' + end + '))',
      advance: { F: 'F!DeliverRootModel("ok1") \\/ F!DeliverError(0)' },
      branches: { Model: 'F!DeliverRootModel("ok1")', Error: 'F!DeliverError(0)' },
    },
    Paint: {
      when: 'F_client.reads # {}',
      advance: { F: 'F!ShowFallback \\/ F!RevealContent \\/ F!FaultOnRejection' },
    },
  },
  terminal: end + ' /\\ (D_stop # "none" \\/ F_visible.view = "content" \\/ F_faulted)',
  invariants: {
    Admission: '(Len(P_observations) = 1) = (Len(D_log) = 4)',
    Priority: '(P_pending = {"sync"}) = (R_schedule[R_order[1]].lane = "sync")',
    GestureOwner: '(R_gestureWalk # 0) = R_schedule[R_order[1]].rendered',
    Demand: '(0 \\in F_client.reads) = (R_schedule[R_order[1]].flushed /\\ Len(P_history) = 1)',
    Stop: 'D_stop # "none" => F_client.reads = {}',
  },
  covers: {
    Interrupted: 'R_gestureWalk # 0 /\\ F_visible.view = "fallback"',
    Revealed: 'R_gestureWalk # 0 /\\ F_visible.view = "content"',
    LateReveal: 'late /\\ F_visible.view = "content"',
    EarlyReveal: '~late /\\ F_visible.view = "content"',
    PortalRetry:
      'D_topology = "portal" /\\ P_history # <<>> /\\ R_gestureWalk # 0 /\\ hadFallback /\\ F_visible.view = "content"',
    Error: 'F_faulted',
    Stopped: 'D_syntheticStop',
  },
  sameHistory: {
    Portal: [
      'step:Click',
      'step:Gesture',
      'step:Checkpoint',
      'cover:Interrupted',
      'branch:Arrive:Model',
      'cover:PortalRetry',
    ],
  },
};

const preemption = {
  models: { P: 'DOMEventPriority', W: 'RootScheduleWorkLoopComposition' },
  steps: {
    Background: { when: 'Len(W_submitted) = 0', advance: { W: 'W!Update("concurrent",FALSE)' } },
    Work: {
      when: 'P_pending = {}',
      advance: {
        W: 'W!Microtask \\/ W!InstallTask \\/ W!BeginCallback \\/ W!YieldCallback \\/ W!CommitCallback \\/ W!FinishLayout \\/ W!Tick',
      },
    },
    Click: {
      when: 'W_yielded /\\ W_callback = "none" /\\ P_observations = <<>>',
      enabledWhen: 'W_yielded /\\ W_callback = "none" /\\ P_observations = <<>>',
      advance: { P: 'P!Admit("click", "none")', W: "W!Update(P_observations'[1].class,FALSE)" },
    },
    Flush: { when: 'P_pending # {}', advance: { P: 'P!Checkpoint', W: 'W!Microtask' } },
  },
  terminal: 'W_receipts = DOMAIN W_submitted /\\ W_phase = "settled" /\\ Len(W_submitted) > 0',
  invariants: {
    Pending: 'P_pending = W_pending \\cap {"sync"}',
    Published: '(2 \\in W_receipts) = (Len(P_history) = 1)',
  },
  covers: { Preempted: 'W_receipts = {2}', Complete: 'W_receipts = {1,2}' },
};

const streamTasks = {
  models: { S: 'SchedulerContractChecked.alt.cfg', F: 'FizzStreamContract' },
  state: { busy: 'FALSE', served: '0' },
  initial: String.raw`F_stream.phase = "live" /\ F_stream.openingReady /\ F_stream.ready = {}`,
  steps: {
    Queue: {
      when: '~busy /\\ ~F!Terminal(F_stream)',
      advance: { S: 'S!Schedule(S_rememberedId,"normal",0)' },
      set: { busy: 'TRUE' },
    },
    Start: { when: 'busy', advance: { S: 'S!Start' } },
    Flush: {
      when: 'busy',
      advance: { S: 'S!Finish', F: true },
      where: "F_actions' = F_actions",
      set: { busy: 'FALSE', served: 'served + 1' },
    },
    Change: { advance: { F: true }, where: "F_actions' > F_actions" },
    Tick: { advance: { S: 'S!Tick' } },
  },
  terminal: 'F!Terminal(F_stream) /\\ ~busy',
  invariants: {
    Bound: 'Len(F_stream.chunks) + (IF F!Terminal(F_stream) THEN 1 ELSE 0) = served',
    Owned: 'busy = (S_task[S_rememberedId].place # "free")',
  },
  covers: {
    Success: 'F!Successful(F_stream)',
    Handoff: 'F_stream.stopped /\\ F!Terminal(F_stream)',
  },
};

export function integrationExamples() {
  return structuredClone({ gestureFlight, preemption, streamTasks });
}
