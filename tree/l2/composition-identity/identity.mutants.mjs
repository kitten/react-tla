const fault = (property, name, find, replace) => ({
  file: 'CompositionIdentity.tla',
  property,
  name: 'identity ' + name,
  find,
  replace,
});

export default [
  fault('AtomicFrames', 'credit retired A for the new A without changing the wake log',
    "IN /\\ work' = next",
    "IN /\\ work' = IF w.number = 2 /\\ Latest = 5 /\\ work.status = \"waiting\"\n" +
    '                 THEN Work("ready", work.owner, Latest) ELSE next'),
  fault('ActivityChildren', 'lose selected shell on hide',
    'IN [owner |-> owner, modes |-> d.modes,',
    'IN [owner |-> IF d.context = 2 THEN NoOwner ELSE owner, modes |-> d.modes,'),
  fault('ActivityRoot', 'skip cleanup for a retained shell on hide',
    'clean == IF remove THEN Log("layout-clean", before.owner) ELSE <<>>',
    'clean == IF remove /\\ ~same THEN Log("layout-clean", before.owner) ELSE <<>>'),
  {
    ...fault('ChildrenRoot', 'decode a parent reset as a retained epoch',
      'H!Frame(Epoch(frame), "root", FALSE,',
      'H!Frame(1, "root", FALSE,'),
    config: 'CompositionIdentity.alt.cfg',
  },
  fault('ChildrenSuspense', 'credit a stale wake by matching only the key',
    '/\\ w.number = number\n  /\\ w.owner = current.owner',
    '/\\ w.key = requests[number].key'),
  fault('ChildrenTransitions', 'carry the transition frame into a fresh owner',
    'transitionBefore |-> AsTransition(Base(owner)),',
    'transitionBefore |-> AsTransition(screen),'),
  fault('RootSuspense', 'discard the retained primary on fallback',
    'identity |-> IF complete THEN Primary(owner) ELSE before.identity,',
    'identity |-> IF complete THEN Primary(owner) ELSE 0,'),
  fault('RootTransitions', 'publish fallback over content during a protected transition',
    'protect == ~complete /\\ d.kind = "transition" /\\ Base(owner).view = "content"',
    'protect == FALSE'),
  fault('RootTransitions', 'publish a result from the previous payload',
    'value |-> IF complete THEN d.payload ELSE before.value,',
    'value |-> IF complete /\\ d.context # 1 THEN screen.value\n' +
      '                ELSE IF complete THEN d.payload ELSE before.value,'),
  fault('AtomicFrames', 'let wake delivery mutate the screen outside a root publication',
    '/\\ UNCHANGED <<root, screen, lastPub>>\n\nNetwork',
    '/\\ screen\' = [screen EXCEPT !.pending = ~@]\n     /\\ UNCHANGED <<root, lastPub>>\n\nNetwork'),
  fault('ServiceEnabled', 'block the first paint',
    'Paint == R!Paint', 'Paint == painted > 0 /\\ R!Paint'),
  fault('Drains', 'allow network delivery to starve',
    '/\\ WF_vars(Network)', '/\\ TRUE'),
  fault('ChildrenSuspense', 'deny reachability of an obsolete A wake while the new A waits',
    'ELSE lastWake.result = old',
    'ELSE /\\ lastWake.result = old\n' +
      '                  /\\ ~(w.number = 2 /\\ lastWake.latest = 5 /\\ old.status = "waiting"\n' +
      '                        /\\ w.key = Key(visible) /\\ w.owner # Owner(visible)\n' +
      '                        /\\ w.owner \\in retired /\\ screen.view = "fallback" /\\ screen.identity = 0)'),
];
