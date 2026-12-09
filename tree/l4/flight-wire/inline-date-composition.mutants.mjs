const file = 'FlightInlineDateRun.tla';
const module = 'FlightInlineDateCompose.tla';
const alt = 'FlightInlineDateCompose.alt.cfg';
const step = 'FlightInlineDateStep.tla';
const dateId = { find: '!.ss = @ + 1 + DText,', replace: '!.ss = @ + 1 + DText, !.nid = @ + 1,' };
const sizeLimit = { find: '/\\ st.cur = S + 1', replace: '/\\ st.cur = S + 1 /\\ st.ss <= S + 1' };
const openLate = { find: '/\\ st.job \\in Items', replace: '/\\ st.job \\in Items \\cup {N + 1}' };
export default [
  { name: 'inline-date-reserves-id', file, module, ...dateId, property: 'Couple' },
  { name: 'inline-date-adds-unit', file, module, config: alt,
    find: 'Mk("D", 0), !.cur = @ + 1]', replace: 'Mk("D", 0), !.pend = @ + 1, !.cur = @ + 1]', property: 'Couple' },
  { name: 'inline-date-frame-keeps-scratch', file, module,
    find: '!.ss = 0, !.cur = 0,', replace: '!.cur = 0,', property: 'Couple' },
  { name: 'inline-date-blob-reads-scratch', file, module,
    find: '!.nid = @ + 1,', replace: '!.nid = @ + IF st.ss > 2 THEN 2 ELSE 1,', property: 'Couple' },
  { name: 'inline-date-parse-waits', file, module,
    find: 'Val("Date", st.np[m]), !.pc = @ + 1]',
    replace: 'Val("Date", st.np[m]), !.deps[m] = @ + 1, !.pc = @ + 1]', property: 'Couple' },
  { name: 'inline-date-size-limit-suspends', file, module, ...sizeLimit, property: 'EnabledAgree' },
  { name: 'inline-date-open-after-items', file, module, ...openLate, property: 'FrameJob' },
  { name: 'inline-date-wake-replaces-value', file, module,
    find: '!.val[b[1]][b[2]] = Val("Blob", 0),',
    replace: '!.val[b[1]] = [x \\in Slots |-> IF x = b[2] THEN Val("Blob", 0) ELSE Val("unset", 0)],',
    property: 'Completed' },
  { name: 'inline-date-fill-parses-twice', file, module,
    find: '!.pi = r.m, !.pc = 1, !.np[r.m] = @ + 1]', replace: '!.pi = r.m, !.pc = 1, !.np[r.m] = @ + 2]',
    property: 'Completed' },
  { name: 'inline-date-early-close', file, module, config: alt,
    find: '/\\ st.pend = 0', replace: '/\\ st.pend <= 1', property: 'NoEarlyClose' },
  { name: 'inline-date-step-reserves-id', file, module: step, ...dateId, property: 'StepCouple' },
  { name: 'inline-date-step-size-limit', file, module: step, ...sizeLimit, property: 'StepEnabledAgree' },
  { name: 'inline-date-step-open-after-items', file, module: step, ...openLate, property: 'StepFrameJob' },
  { name: 'inline-date-step-adds-unit', file, module: step,
    find: 'Mk("D", 0), !.cur = @ + 1]', replace: 'Mk("D", 0), !.pend = @ + 1, !.cur = @ + 1]', property: 'StepCouple' },
  { name: 'inline-date-step-frame-keeps-scratch', file, module: step,
    find: '!.ss = 0, !.cur = 0,', replace: '!.cur = 0,', property: 'StepCouple' },
  { name: 'inline-date-step-blob-reads-scratch', file, module: step,
    find: '!.nid = @ + 1,', replace: '!.nid = @ + IF st.ss > 2 THEN 2 ELSE 1,', property: 'StepCouple' },
  { name: 'inline-date-step-parse-waits', file, module: step,
    find: 'Val("Date", st.np[m]), !.pc = @ + 1]',
    replace: 'Val("Date", st.np[m]), !.deps[m] = @ + 1, !.pc = @ + 1]', property: 'StepCouple' },
];
