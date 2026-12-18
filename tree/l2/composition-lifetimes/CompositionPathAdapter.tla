---- MODULE CompositionPathAdapter ----
EXTENDS Naturals, Sequences
CONSTANT Encode(_)
LOCAL D == INSTANCE ChildrenContract
LOCAL Text == INSTANCE TLC

\* @ref LLP 0471#b1
\* A tagged explicit key always occupies one segment, including the empty key.
Element(kind, key) ==
  D!Leaf("element", kind, IF key.present THEN Encode(key.value) ELSE "")
Array(items) == D!Collection(items)
Hole == D!Leaf("null", "", "")

\* Consume a materialized flat array of elements, with one key per whole path.
\* D!ToArray visits holes before discarding them. Duplicate paths are passed
\* on to the caller's unique-sibling check, which rejects the whole offer.
Path(segments) == [j \in DOMAIN segments |-> Text!ToString(segments[j])]

Normalize(input) ==
  LET entries == D!ToArray(input)
  IN [i \in DOMAIN entries |-> <<Path(entries[i].path), entries[i].value>>]
====
