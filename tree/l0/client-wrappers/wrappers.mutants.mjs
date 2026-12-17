const client = 'ClientWrappers.tla';
const lazy = 'LazyLoader.tla';
export default [
  [client, 'context-default-lost', 'ContextShape', 'fallback = <<0, 0>> /\\ current', 'fallback = <<0, 1>> /\\ current'],
  [client, 'legacy-reads-default', 'ConsumerRead', "legacy' = provider", "legacy' = 0"],
  [client, 'ref-always-sealed', 'NewObject', "fresh' = <<TRUE, TRUE, dev>>", "fresh' = <<TRUE, TRUE, TRUE>>"],
  [client, 'ref-reinitialized', 'HeldObject', 'THEN n ELSE current', 'THEN n ELSE n'],
  [client, 'forward-leaks-ref', 'Forwarded', "forward' = <<TRUE, FALSE, attached>>", "forward' = <<TRUE, TRUE, attached>>"],
  [client, 'insertion-restarts', 'InsertionOrder', 'IF nextDep = dep', 'IF FALSE'],
  [client, 'owner-frame-lost', 'OwnerCapture', 'owner\' = IF dev THEN <<"child", "WrapOwner">>', 'owner\' = IF dev THEN <<"WrapOwner">>'],
  [client, 'alias-warns-production', 'AliasWarning', 'IF prefixed /\\ dev', 'IF prefixed'],
  [lazy, 'lazy-load-each-attempt', 'LoadOnce', 'THEN calls + 1 ELSE calls', 'THEN calls + 1 ELSE calls + 1'],
  [lazy, 'lazy-discard-rejection', 'Settled', 'IF reject THEN "rejected"', 'IF FALSE THEN "rejected"'],
].map(([file, name, property, find, replace]) => ({file, name, property, find, replace}));
