---- MODULE ClientCache ----
EXTENDS Naturals, Sequences

VARIABLES pin, dev, seedFirst, step, renders, calls, resource, stable, warnings,
          active, reading, uncached
vars == <<pin, dev, seedFirst, step, renders, calls, resource, stable, warnings,
          active, reading, uncached>>

Init ==
  /\ pin \in BOOLEAN /\ dev \in BOOLEAN /\ seedFirst \in BOOLEAN
  /\ step = 0 /\ renders = 0 /\ calls = 0 /\ resource = 0
  /\ stable = TRUE /\ warnings = 0 /\ active = FALSE /\ reading = <<>> /\ uncached = <<0, TRUE>>

\* Mount, enable reads, refresh, disable reads, refresh, enable reads.
Advance ==
  /\ step < 6
  /\ LET next == step + 1
         refresh == next \in {3,5}
         seeded == refresh /\ (seedFirst = (next = 3))
         render == ~refresh \/ pin
         initialize == pin /\ (next = 1 \/ (refresh /\ ~seeded))
         read == IF refresh THEN active ELSE next \in {2,6}
     IN /\ step' = next
        /\ renders' = IF render THEN renders + 1 ELSE renders
        /\ calls' = IF initialize THEN calls + 1 ELSE calls
        /\ resource' = IF initialize THEN calls + 1 ELSE IF pin /\ seeded THEN 17 ELSE resource
        /\ warnings' = IF dev /\ ~pin /\ seeded THEN warnings + 1 ELSE warnings
        /\ active' = read
        /\ reading' = IF read THEN <<4,3>> ELSE <<>>
        /\ uncached' = IF render THEN <<uncached[1] + 2, TRUE>> ELSE uncached
  /\ UNCHANGED <<pin, dev, seedFirst, stable>>

Next == Advance
Spec == Init /\ [][Next]_vars

\* @ref LLP 0405#b1 @ref LLP 0405#b2
ClientBypass == uncached = <<2 * renders, TRUE>>

\* @ref LLP 0405#b3
ClientFactory ==
  IF pin THEN
    /\ resource = (IF seedFirst THEN <<0,1,1,17,17,2,2>> ELSE <<0,1,1,2,2,17,17>>)[step + 1]
    /\ calls = (IF step = 0 THEN 0 ELSE IF step < (IF seedFirst THEN 5 ELSE 3) THEN 1 ELSE 2)
  ELSE resource = 0 /\ calls = 0

\* @ref LLP 0405#b4
Refresh ==
  /\ stable
  /\ renders = (IF pin THEN step ELSE <<0,1,2,2,3,3,4>>[step + 1])
  /\ warnings = (IF ~pin /\ dev /\ step >= (IF seedFirst THEN 3 ELSE 5) THEN 1 ELSE 0)

\* @ref LLP 0405#b6
ConditionalUse ==
  reading = (IF step \in {2,3,6} THEN <<4,3>> ELSE <<>>)
====
