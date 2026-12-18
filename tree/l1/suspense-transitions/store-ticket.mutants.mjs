const mutant = (name, property, find, replace) => ({file: 'StoreTransitionTicket.tla', name, property, find, replace});
export default [
  mutant('hide protected content on the stable owner', 'ProtectedScreen',
    'kind = "transition" /\\ owner = 1', 'FALSE'),
  mutant('protect the old content across owner replacement', 'ProtectedScreen',
    'kind = "transition" /\\ owner = 1', 'kind = "transition"'),
  mutant('forget the second registered store sample', 'ProtectedScreen',
    'B!Save(version, TRUE)', 'B!Save(version, samples = <<>>)'),
  mutant('accept stale suspended snapshots at seal', 'ReviewCut',
    'IF Stale \\/ debt = "sync"', 'IF debt = "sync"'),
  mutant('reuse a discarded store attempt', 'ReviewCut',
    "attempt' = attempt + 1", "attempt' = attempt"),
  mutant('publish a different commit from the sealed ticket', 'TicketRefinement',
    "published' = Batch(sealed.id, sealed.values)", "published' = Batch(sealed.id + 1, sealed.values)"),
  mutant('skip the refresh of a post-seal write', 'ReviewCut',
    'IF published.values[1] # version', 'IF FALSE'),
  {...mutant('display successful content after a resource rejection', 'ReviewCut',
    "view' = IF failure THEN \"error\" ELSE \"content\"", "view' = \"content\""), config: 'StoreTransitionTicket.alt.cfg'},
];
