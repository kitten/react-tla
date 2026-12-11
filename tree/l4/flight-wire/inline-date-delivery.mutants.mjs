const file = 'FlightInlineDateRun.tla';
const module = 'FlightInlineDateDelivery.tla';

export default [
  { name: 'inline-date-delivery-missed-ready-blob', file, module, config: 'FlightInlineDateDelivery.alt.cfg',
    find: 'THEN [st EXCEPT !.val[m][s] = Val("Blob", 0), !.pc = @ + 1]',
    replace: 'THEN [st EXCEPT !.val[m][s] = Val("null", 0), !.pc = @ + 1]',
    property: 'DeliveryPreserves' },
  { name: 'inline-date-reordered-definitions', file, module,
    find: 'DefRow(b, st.nid + i - 1)', replace: 'DefRow(b, st.nid + W - i)', property: 'FIFOReceipt' },
  { name: 'inline-date-early-terminal', file, module,
    find: '!.terminal = st.latch]', replace: '!.terminal = TRUE]', property: 'TerminalDemand' },
  { name: 'inline-date-terminal-unit-paid-at-queue', file, module,
    find: 'Append(@, CRow), !.job = N + 2]', replace: 'Append(@, CRow), !.job = N + 2, !.pend = @ - 1]',
    property: 'DrainAccounting' },
  { name: 'inline-date-terminal-demand-disabled', file, module,
    find: 'st.calls < N + 1', replace: 'st.calls < N', property: 'DemandAndDrain' },
  { name: 'inline-date-eof-disabled', file, module,
    find: '/\\ st.closed /\\ st.w = <<>> /\\ ~st.eof',
    replace: '/\\ st.closed /\\ st.w = <<>> /\\ st.eof', property: 'DemandAndDrain' },
];
