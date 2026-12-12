---- MODULE ChildrenContract ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea, ReactChildren.js.
EXTENDS Naturals, Sequences

Leaf(kind, value, key) == [kind |-> kind, value |-> value, key |-> key, items |-> <<>>]
Collection(items) == [kind |-> "array", value |-> "", key |-> "", items |-> items]
Entry(kind, value, path) == [kind |-> kind, value |-> value, path |-> path]
Segment(child, index) == IF child.key = "" THEN index ELSE child.key

RECURSIVE Walk(_, _), WalkItems(_, _, _)
Walk(child, path) ==
  IF child.kind = "array" THEN WalkItems(child.items, path, 1)
  ELSE IF child.kind \in {"boolean", "undefined", "null"}
    THEN <<Entry("null", "", path)>>
    ELSE <<Entry(child.kind, child.value, path)>>

WalkItems(items, path, index) ==
  IF index > Len(items) THEN <<>>
  ELSE Walk(items[index], Append(path, Segment(items[index], index - 1)))
       \o WalkItems(items, path, index + 1)

Visit(child) ==
  CASE child.kind \in {"null", "undefined"} -> <<>>
    [] child.kind = "array" -> Walk(child, <<>>)
    [] OTHER -> Walk(child, <<Segment(child, 0)>>)

ToArray(child) == SelectSeq(Visit(child), LAMBDA entry: entry.kind # "null")
Only(child) == child.kind \in {"element", "fragment"}
====
