const file = 'FlightSurplusNext.tla';
const alt = 'FlightSurplusNext.alt.cfg';
// LLP 0155 B10. The tree cfg has a record item, a text item, a return
// writer with a definition and five calls; the alternate cfg has one record
// item, no return writer and four calls.
export default [
  { name: 'surplus-advance-after-latch', file,
    find: "/\\ cr' = cr \\* fast path: no cursor advance", replace: "/\\ cr' = cr + 1",
    property: 'CursorLaw' },
  { name: 'surplus-advance-after-latch-alt', file, config: alt,
    find: "/\\ cr' = cr \\* fast path: no cursor advance", replace: "/\\ cr' = cr + 1",
    property: 'CursorLaw' },
  { name: 'surplus-append-after-latch', file,
    find: 'IF closed \\* latched', replace: 'IF FALSE', property: 'SurplusSplit' },
  { name: 'surplus-terminal-past-reservations', file,
    find: 'Fill(wi, Term, "close")', replace: 'Fill(Len(buf), Term, "close")', property: 'SharpCursor' },
  { name: 'surplus-overwrite-terminal', file,
    find: 'Fill(wi, Undef, "loop")', replace: 'Fill(wi - 1, Undef, "loop")', property: 'OutcomeLaw' },
  { name: 'surplus-payload-in-extra', file,
    find: 'Fill(wi, Undef, "loop")', replace: 'Fill(wi, Term, "loop")', property: 'OnlyTerminalReadsWriter' },
  { name: 'surplus-fast-path-reuses-object', file,
    find: "/\\ objs' = objs + 1 \\* fast path object", replace: "/\\ objs' = objs", property: 'DistinctSites' },
  { name: 'surplus-loop-rewrites', file,
    find: "  /\\ wi' = wi + 1\n  /\\ Fill(wi, Undef", replace: "  /\\ wi' = wi\n  /\\ Fill(wi, Undef",
    property: 'WriteOnce' },
  { name: 'surplus-early-witness', file,
    find: 'CASE WitnessKind = "early"', replace: 'CASE TRUE', property: 'ExcludeWitness' },
  { name: 'surplus-terminal-witness', file,
    find: '[] WitnessKind = "terminal"', replace: '[] TRUE', property: 'ExcludeWitness' },
  { name: 'surplus-late-witness', file,
    find: '[] WitnessKind = "late"', replace: '[] TRUE', property: 'ExcludeWitness' },
  { name: 'surplus-reentrant-witness', file,
    find: '[] WitnessKind = "reentrant"', replace: '[] TRUE', property: 'ExcludeWitness' },
];
