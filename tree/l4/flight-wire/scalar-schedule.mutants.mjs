const file = 'FlightScalarSchedule.tla';
const alt = 'FlightScalarSchedule.alt.cfg';
const walkTail = `                   THEN /\\ model' = [model EXCEPT ![j] = TRUE] /\\ Ping(j)
                        /\\ UNCHANGED resQ
                   ELSE /\\ resQ' = IF resd[j] THEN resQ \\cup {j} ELSE resQ
                        /\\ UNCHANGED <<model, pinged, wMic, wMac>>
                /\\ UNCHANGED <<imp, syms>>
  /\\ UNCHANGED <<st, dest, piped, job, ph, fd, batch, firstQ, openQ, rs, mode, resd, reg>>
`;
export default [
  // performWork iterates the live pingedTasks array: an early ping during
  // the walk joins the first-pass batch.
  { name: 'schedule-no-snapshot', file, property: 'RootStep',
    find: walkTail,
    replace: `                   THEN /\\ model' = [model EXCEPT ![j] = TRUE]
                        /\\ UNCHANGED <<resQ, pinged, wMic, wMac>>
                   ELSE /\\ resQ' = IF resd[j] THEN resQ \\cup {j} ELSE resQ
                        /\\ UNCHANGED <<model, pinged, wMic, wMac>>
                /\\ UNCHANGED <<imp, syms>>
  /\\ batch' = IF A!Order[cur][1] = "p" /\\ mode[A!Order[cur][2]] = "early"
               THEN batch \\cup {A!Order[cur][2]} ELSE batch
  /\\ UNCHANGED <<st, dest, piped, job, ph, fd, firstQ, openQ, rs, mode, resd, reg>>
` },
  // An early Promise is rendered inside the walk.
  { name: 'schedule-early-retry-in-walk', file, config: alt, property: 'RootStep',
    find: `/\\ ts' = [ts EXCEPT ![j] = "pending"]`,
    replace: `/\\ ts' = [ts EXCEPT ![j] = IF mode[j] = "early" THEN "completed" ELSE "pending"]` },
  // The native reaction pings the task before it sets task.model.
  { name: 'schedule-ping-before-model', file, property: 'RetryStep',
    find: `/\\ resQ' = resQ \\ {j} /\\ model' = [model EXCEPT ![j] = TRUE] /\\ Ping(j)`,
    replace: `/\\ resQ' = resQ \\ {j} /\\ model' = model /\\ Ping(j)` },
  { name: 'schedule-promise-not-counted', file, property: 'CountStep',
    find: `IN /\\ nci' = nci + 1 /\\ pend' = pend + 1`,
    replace: `IN /\\ nci' = nci + 1 /\\ pend' = pend` },
  // The constructor reserves one more ID before the root task.
  { name: 'schedule-constructor-extra-id', file, property: 'InitialBoundary',
    find: `/\\ imp = 0 /\\ reg = <<>> /\\ nci = 1 /\\ pend = 1 /\\ syms = 0`,
    replace: `/\\ imp = 0 /\\ reg = <<>> /\\ nci = 2 /\\ pend = 1 /\\ syms = 0` },
  // A regular row is queued before the root row.
  { name: 'schedule-row-before-root', file, property: 'FlushStep',
    find: `/\\ imp = 0 /\\ reg = <<>> /\\ nci = 1 /\\ pend = 1 /\\ syms = 0`,
    replace: `/\\ imp = 0 /\\ reg = <<1>> /\\ nci = 1 /\\ pend = 2 /\\ syms = 0` },
  // pipe() can interrupt the walk and flush its import rows.
  { name: 'schedule-pipe-inside-walk', file, property: 'GuardsHold',
    find: `/\\ Idle /\\ ~piped /\\ st # "closed"`,
    replace: `/\\ (Idle \\/ ph = "walk") /\\ ~piped /\\ st # "closed"` },
  { name: 'schedule-retry-keeps-task', file, config: alt, property: 'Inductive',
    find: `/\\ InRetry /\\ j \\in batch\n  /\\ batch' = batch \\ {j}`,
    replace: `/\\ InRetry /\\ j \\in batch\n  /\\ batch' = batch` },
  // A ping on an OPEN request schedules no performWork.
  { name: 'schedule-open-ping-unscheduled', file, property: 'EventualClose',
    find: `ELSE wMac' = wMac + 1 /\\ UNCHANGED wMic`,
    replace: `ELSE UNCHANGED <<wMic, wMac>>` },
  // The schedule binds the live LLP 0165 guards. After backpressure a
  // regular row is written while import rows stay queued (:8050-8186).
  { name: 'schedule-abstract-reg-waits-for-imports', file: 'FlightScalarIndependence.tla',
    module: file, config: 'FlightScalarSchedule.cfg', property: 'GuardsHold',
    find: '[] OTHER -> st.walked /\\ st.regQ # <<>>',
    replace: '[] OTHER -> st.walked /\\ st.regQ # <<>> /\\ st.impQ = <<>>' },
];
