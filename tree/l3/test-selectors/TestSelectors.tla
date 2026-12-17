---- MODULE TestSelectors ----
EXTENDS Naturals, Sequences

\* Supporting mutation host. The two Card functions have equal names
\* and distinct identities. Hosts are in breadth-first order.
Panels == <<"a", "b">>
Visible(h) ==
  SelectSeq(<<"a", "b", "edit", "cancel", "mask", "help", "inner", "secret">>,
            LAMBDA n : ~(h /\ n \in {"mask", "secret"}))
Ancestors(n) ==
  CASE n \in {"edit", "cancel", "mask"} -> {"a"}
    [] n = "inner" -> {"a", "edit"}
    [] n = "secret" -> {"a", "mask"}
    [] n = "help" -> {"b"}
    [] OTHER -> {}
Follow(starts, ends, sameNode) ==
  SelectSeq(ends, LAMBDA n :
    \E i \in DOMAIN starts : starts[i] \in Ancestors(n) \/ (sameNode /\ starts[i] = n))
InCard(n) == n = "a"
Component(k) == SelectSeq(Panels, LAMBDA n : InCard(n) = (k = 1))
Role(n) ==
  CASE n \in {"edit", "cancel", "inner"} -> "button"
    [] n \in {"help", "secret"} -> "link"
    [] n = "mask" -> "none"
    [] OTHER -> "group"
ByRole(h, r) ==
  \* The button within edit is below an already matched button.
  SelectSeq(Visible(h), LAMBDA n : Role(n) = r /\ n # "inner")
LinksBelow(h, panel) ==
  Follow(<<panel>>, ByRole(h, "link"), TRUE)

\* Finite projections of data-testname, host text and input spellings.
Fold(s) ==
  CASE s \in {"eDiT", "EdIt"} -> "edit"
    [] s = "Alpha" -> "alpha"
    [] OTHER -> s
ByName(h, s) ==
  SelectSeq(Visible(h), LAMBDA n :
    (n = "edit" /\ Fold("EdIt") = Fold(s)) \/ (n = "a" /\ Fold("Alpha") = Fold(s)))
Private == <<"P","r","i","v","a","t","e">>
Label(n) ==
  CASE n = "edit" -> <<"S","a","v","e"," ","c","h","a","n","g","e","s">>
    [] n = "cancel" -> <<"E","x","i","t">>
    [] n = "help" -> <<"H","e","l","p">>
    [] n = "secret" -> Private
    [] OTHER -> <<>>
Contains(label, part) ==
  IF Len(label) < Len(part) THEN FALSE
  ELSE \E i \in 1..(Len(label) - Len(part) + 1) : SubSeq(label, i, i + Len(part) - 1) = part
ByText(h, s) ==
  SelectSeq(Visible(h), LAMBDA n : Contains(Label(n), s))
HasPrivate(h, panel) ==
  Follow(LinksBelow(h, panel), ByText(h, Private), TRUE) # <<>>
Descriptor(tag, matches) == [tag |-> tag, retained |-> TRUE, matches |-> matches]

Focus(h, allowed) ==
  LET nodes == Visible(h)
      hits == {i \in DOMAIN nodes : nodes[i] \in allowed}
      stop == IF hits = {} THEN Len(nodes) ELSE CHOOSE i \in hits : \A j \in hits : i <= j
  IN [ok |-> hits # {}, attempts |-> SubSeq(nodes, 1, stop)]

\* The diagnostic consumes at most one selector per node. Formatting
\* :has recurses on the same descriptor (LLP 0402 R-206 and R-207).
Diagnostic(starts, ends, split) ==
  IF Follow(starts, ends, FALSE) = <<>> THEN split ELSE <<>>
DescribeHas == <<"overflow">>
Queries(h) ==
  LET links == LinksBelow(h, "a")
      edit == ByName(h, "eDiT")
      text == ByText(h, <<"a","v","e">>)
  IN [component |-> Descriptor("selector.component", Component(1)),
      other |-> Component(2),
      has |-> Descriptor("selector.has_pseudo_class",
                         SelectSeq(Panels, LAMBDA n : HasPrivate(h, n))),
      reversed |-> SelectSeq(Panels, LAMBDA n :
        Follow(Follow(<<n>>, ByRole(h, "button"), TRUE), ByName(h, "Alpha"), TRUE) # <<>>),
      role |-> Descriptor("selector.role", ByRole(h, "link")),
      absent |-> ByRole(h, "missing"),
      name |-> Descriptor("selector.test_id", edit),
      prefix |-> ByName(h, "Ed"),
      text |-> Descriptor("selector.text", text),
      folded |-> ByText(h, <<"A","V","E">>),
      buttons |-> ByRole(h, "button"),
      scoped |-> links,
      same |-> Follow(edit, text, TRUE),
      ordered |-> Follow(Component(1), ByRole(h, "link"), TRUE),
      backwards |-> Follow(ByRole(h, "link"), Component(1), TRUE),
      first |-> Focus(h, {"cancel", "help"}),
      secret |-> Focus(h, {"secret"}),
      success |-> Diagnostic(Component(1), edit, <<"<Card>", "edit">>),
      partial |-> Diagnostic(Component(1), ByRole(h, "missing"), <<"<Card>", "[role=\"missing\"] > \"Save\"">>),
      sameDiagnostic |-> Diagnostic(edit, text, <<"[data-testname=\"edit\"]", "\"ave\"">>),
      hasDiagnostic |-> DescribeHas]

Boxes == {<<1,1,2,2>>, <<4,0,2,4>>, <<0,4,4,2>>, <<3,0,2,4>>, <<5,0,2,4>>, <<2,2,4,4>>}
Rect(x, y, w, h) == [x |-> x, y |-> y, width |-> w, height |-> h]
Base == Rect(0, 0, 4, 4)
Merge(b) ==
  LET x == b[1]
      y == b[2]
      right == x + b[3]
      bottom == y + b[4]
  IN IF right <= 4 /\ bottom <= 4 THEN <<Base>>
     ELSE IF y = 0 /\ bottom = 4 /\ x <= 4 THEN <<Rect(0, 0, right, 4)>>
     ELSE IF x = 0 /\ right = 4 /\ y <= 4 THEN <<Rect(0, 0, 4, bottom)>>
     ELSE <<Base, Rect(x, y, b[3], b[4])>>

VARIABLES dev, phase, hidden, box, targets, result
vars == <<dev, phase, hidden, box, targets, result>>
Init ==
  /\ dev \in BOOLEAN
  /\ phase = "idle" /\ hidden = FALSE
  /\ box = <<>> /\ targets = <<>> /\ result = <<>>

Start ==
  /\ phase = "idle"
  /\ \/ /\ phase' = "query" /\ hidden' \in BOOLEAN
        /\ result' = Queries(hidden')
        /\ UNCHANGED <<box, targets>>
     \/ /\ phase' = "geometry" /\ box' \in Boxes
        /\ result' = Merge(box')
        /\ UNCHANGED <<hidden, targets>>
     \/ /\ phase' = "setup" /\ targets' = <<"a">>
        /\ result' = << <<"setup", targets'>> >>
        /\ UNCHANGED <<hidden, box>>

\* The host keeps both objects alive and varies which match. The commit
\* callback closes over the original array even on the second update.
Delta(before, after) ==
  LET removed == SelectSeq(before, LAMBDA n : ~ (\E i \in DOMAIN after : after[i] = n))
      added == SelectSeq(after, LAMBDA n : ~ (\E i \in DOMAIN before : before[i] = n))
  IN [i \in DOMAIN removed |-> <<"unobserve", removed[i]>>] \o
     [i \in DOMAIN added |-> <<"observe", added[i]>>]
Watch ==
  /\ UNCHANGED <<hidden, box>>
  /\ \/ /\ phase \in {"setup", "first"}
        /\ phase' = IF phase = "setup" THEN "first" ELSE "second"
        /\ targets' \in {<<>>, <<"a">>, <<"b">>, Panels}
        /\ result' = IF dev THEN Delta(<<"a">>, targets') ELSE <<>>
     \/ /\ phase = "second" /\ phase' = "disconnect"
        /\ result' = << <<"disconnect">> >>
        /\ UNCHANGED targets
     \/ /\ phase = "disconnect" /\ phase' = "after"
        /\ targets' = <<"b">> /\ result' = <<>>
Next == UNCHANGED dev /\ (Start \/ Watch)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0402#b1
ComponentIdentity ==
  phase = "query" =>
    /\ result.component = [tag |-> "selector.component", retained |-> TRUE, matches |-> <<"a">>]
    /\ result.other = <<"b">>
\* @ref LLP 0402#b2
HasPath ==
  phase = "query" =>
    /\ result.has = [tag |-> "selector.has_pseudo_class", retained |-> TRUE,
                     matches |-> IF hidden THEN <<>> ELSE <<"a">>]
    /\ result.reversed = <<>>
\* @ref LLP 0402#b3
RoleMatch ==
  phase = "query" =>
    /\ result.role = [tag |-> "selector.role", retained |-> TRUE,
                      matches |-> IF hidden THEN <<"help">> ELSE <<"help", "secret">>]
    /\ result.absent = <<>>
\* @ref LLP 0402#b4
TestNameMatch ==
  phase = "query" =>
    /\ result.name = [tag |-> "selector.test_id", retained |-> TRUE, matches |-> <<"edit">>]
    /\ result.prefix = <<>>
\* @ref LLP 0402#b5
TextMatch ==
  phase = "query" =>
    /\ result.text = [tag |-> "selector.text", retained |-> TRUE, matches |-> <<"edit">>]
    /\ result.folded = <<>>
\* @ref LLP 0402#b6
InstanceRoots ==
  phase = "query" =>
    /\ result.buttons = <<"edit", "cancel">>
    /\ result.scoped = (IF hidden THEN <<>> ELSE <<"secret">>)
    /\ result.same = <<"edit">>
    /\ result.ordered = result.scoped /\ result.backwards = <<>>
\* @ref LLP 0402#b7
RectGeometry ==
  phase = "geometry" =>
    result = CASE box[1] = 1 -> <<Base>>
               [] box[1] = 4 -> <<Rect(0, 0, 6, 4)>>
               [] box[2] = 4 -> <<Rect(0, 0, 4, 6)>>
               [] box[1] = 3 -> <<Rect(0, 0, 5, 4)>>
               [] OTHER -> <<Base, Rect(box[1], box[2], box[3], box[4])>>
\* @ref LLP 0402#b8
FocusOrder ==
  phase = "query" =>
    LET prefix == <<"a", "b", "edit", "cancel">>
    IN /\ result.first = [ok |-> TRUE, attempts |-> prefix]
       /\ result.secret.ok = ~hidden
       /\ result.secret.attempts = prefix \o
            (IF hidden THEN <<"help", "inner">> ELSE <<"mask", "help", "inner", "secret">>)
\* @ref LLP 0402#b9
FailureDescription ==
  phase = "query" =>
    /\ result.success = <<>>
    /\ result.partial = <<"<Card>", "[role=\"missing\"] > \"Save\"">>
    /\ result.sameDiagnostic = <<"[data-testname=\"edit\"]", "\"ave\"">>
    /\ result.hasDiagnostic = <<"overflow">>
\* @ref LLP 0402#b10
ObserverLifecycle ==
  CASE phase = "setup" -> targets = <<"a">> /\ result = << <<"setup", <<"a">>>> >>
    [] phase \in {"first", "second"} ->
         result = IF ~dev \/ targets = <<"a">> THEN <<>>
                  ELSE IF targets = <<>> THEN << <<"unobserve", "a">> >>
                  ELSE IF targets = <<"b">> THEN << <<"unobserve", "a">>, <<"observe", "b">> >>
                  ELSE << <<"observe", "b">> >>
    [] phase = "disconnect" -> result = << <<"disconnect">> >>
    [] phase = "after" -> result = <<>>
    [] OTHER -> TRUE
====
