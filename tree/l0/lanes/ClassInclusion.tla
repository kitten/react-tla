---- MODULE ClassInclusion ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberLane.js:782, ReactFiberHooks.js:1380.
\* Class vocabulary only. Lane bitmasks stay in the lanes leaf.
EXTENDS Naturals, Sequences, FiniteSets

MaxId == 3
Classes == {"sync", "d1", "d2"}

Through(items, boundary) == SelectSeq(items, LAMBDA item: item.id < boundary)

\* A submitted request is included when its class meets the render selection,
\* or when an earlier publication already acknowledged it.
IncludedIds(items, acknowledged, includedClasses, boundary) ==
  LET available == Through(items, boundary)
      chosen == {i \in DOMAIN available :
                   available[i].id \in acknowledged \/
                   available[i].classes \cap includedClasses # {}}
  IN {available[i].id : i \in chosen}

====
