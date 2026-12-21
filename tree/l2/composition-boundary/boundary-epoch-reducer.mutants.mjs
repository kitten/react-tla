const file = 'BoundaryEpochReducer.tla';

export default [
  {
    name: 'same-key reset clears the latched fallback', file,
    find: 'Cut(screen, EB!Event("reset"',
    replace: 'Cut([screen EXCEPT !.view = "child"], EB!Event("reset"',
    property: 'BoundaryOutcome',
  },
  {
    name: 'boundary cut drops the old owner without retiring it', file,
    find: "retired' = retired \\cup ({screen.owner} \\ {0, next.owner})",
    replace: "retired' = retired",
    property: 'RetiresAtCut',
  },
  {
    name: 'a changed-key reset reuses the fallback owner and epoch', file,
    find: 'next == Screen("child", key, serial, serial, value)',
    replace: `next == IF screen.view = "fallback"
                 THEN Screen("child", key, screen.epoch, screen.owner, value)
                 ELSE Screen("child", key, serial, serial, value)`,
    property: 'RetiresAtCut',
  },
  {
    name: 'keyed reset initializes a lazy reducer from its raw argument', file,
    find: 'LET value == IF lazy THEN Initialize(arg) ELSE arg',
    replace: 'LET value == IF lazy /\\ screen.view # "fallback" THEN Initialize(arg) ELSE arg',
    property: 'FreshReducer',
  },
  {
    name: 'reusing the fallback owner bypasses lazy initialization on reset', file,
    find: `LET value == IF lazy THEN Initialize(arg) ELSE arg
         next == Screen("child", key, serial, serial, value)`,
    replace: `LET value == IF lazy /\\ screen.view # "fallback" THEN Initialize(arg) ELSE arg
         next == IF screen.view = "fallback"
                 THEN Screen("child", key, screen.epoch, screen.owner, value)
                 ELSE Screen("child", key, serial, serial, value)`,
    property: 'FreshReducer',
  },
  {
    name: 'a stale handle gets the current primary owner stamped on its receipt', file,
    find: "mail' = Append(mail, Receipt(handle, action))",
    replace: "mail' = Append(mail, Receipt(IF screen.view = \"child\" THEN screen.owner ELSE handle, action))",
    property: 'DispatchReceipts',
  },
  {
    name: 'a changed-key reset silently drops queued dispatch receipts', file,
    find: '  /\\ UNCHANGED <<mail, sent, invocation, drains, renders>>',
    replace: `  /\\ mail' = IF screen.view = "fallback" /\\ next.key # screen.key THEN <<>> ELSE mail
  /\\ UNCHANGED <<sent, invocation, drains, renders>>`,
    property: 'DispatchReceipts',
  },
  {
    name: 'a saved dispatch crosses the reducer remount', file,
    find: 'LAMBDA m : screen.view = "child" /\\ m.owner = screen.owner',
    replace: 'LAMBDA m : screen.view = "child"',
    property: 'OwnedDispatch',
  },
  {
    name: 'draining two live receipts drops the first and leaves the second pending', file,
    find: `  /\\ LET batch == SelectSeq(mail, LAMBDA m : screen.view = "child" /\\ m.owner = screen.owner)
         value == Apply(screen.value, batch)
     IN /\\ screen' = [screen EXCEPT !.value = value]
        /\\ mail' = <<>>
        /\\ renders' = renders + IF batch = <<>> THEN 0 ELSE 1
        /\\ publications' = publications + IF value = screen.value THEN 0 ELSE 1`,
    replace: `  /\\ IF Len(mail) = 2 /\\ screen.view = "child" /\\ (\\A i \\in DOMAIN mail : mail[i].owner = screen.owner)
     THEN /\\ mail' = Tail(mail)
          /\\ UNCHANGED <<screen, renders, publications>>
     ELSE LET batch == SelectSeq(mail, LAMBDA m : screen.view = "child" /\\ m.owner = screen.owner)
              value == Apply(screen.value, batch)
          IN /\\ screen' = [screen EXCEPT !.value = value]
             /\\ mail' = <<>>
             /\\ renders' = renders + IF batch = <<>> THEN 0 ELSE 1
             /\\ publications' = publications + IF value = screen.value THEN 0 ELSE 1`,
    property: 'OwnedDispatch',
  },
  {
    name: 'a remounted reducer folds two current entries in reverse order', file,
    config: 'BoundaryEpochReducer.alt.cfg',
    find: 'value == Apply(screen.value, batch)',
    replace: `value == IF screen.epoch > 1
                  THEN Apply(screen.value, [i \\in DOMAIN batch |-> batch[Len(batch) + 1 - i]])
                  ELSE Apply(screen.value, batch)`,
    property: 'OwnedDispatch',
  },
  {
    name: "fault-changes-boundary-key", file,
    find: "Screen(\"fallback\", screen.key, screen.epoch",
    replace: "Screen(\"fallback\", 1 - screen.key, screen.epoch",
    property: "BoundaryOutcome",
  },
  {
    name: "fault-omits-uncaught", file,
    find: "caught \\in BOOLEAN : Fault(caught)",
    replace: "caught \\in {TRUE} : Fault(caught)",
    property: "BoundaryChoices",
  },
  {
    name: "fault-omits-same-key", file,
    find: "  \\/ SameKey",
    replace: "",
    property: "BoundaryChoices",
  },
  {
    name: "fault-omits-lazy-mount", file,
    find: "lazy \\in BOOLEAN : Mount(key, arg, lazy)",
    replace: "lazy \\in {FALSE} : Mount(key, arg, lazy)",
    property: "BoundaryChoices",
  },
  {
    name: "fault-omits-stale-handle", file,
    find: "\\E handle \\in handles, action",
    replace: "\\E handle \\in (handles \\ retired), action",
    property: "BoundaryChoices",
  },
  {
    name: "fault-skips-stale-drain", file,
    find: "/\\ drains' = drains + 1\n     /\\ Drain",
    replace: "/\\ drains' = drains + 1\n     /\\ screen.view = \"child\" /\\ Drain",
    property: "BoundaryChoices",
  },
];
