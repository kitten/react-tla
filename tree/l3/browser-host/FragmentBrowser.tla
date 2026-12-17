---- MODULE FragmentBrowser ----
EXTENDS Naturals, Sequences
VARIABLES phase, same, clear, aborted, delivered, focus, observed, widths, visible, advanced
vars == <<phase, same, clear, aborted, delivered, focus, observed, widths, visible, advanced>>
Nodes == <<"a", "b", "p", "c">>
Init ==
  /\ phase = "start" /\ same = FALSE /\ clear = TRUE /\ aborted = 0
  /\ delivered = <<>> /\ focus = <<>> /\ observed = <<>> /\ widths = <<>>
  /\ visible = <<>> /\ advanced = FALSE

Sample(p, children, targets, size) ==
  /\ phase' = p /\ advanced' = TRUE
  /\ same' = (p # "unmount") /\ clear' = (p = "unmount")
  /\ delivered' = children
  /\ aborted' = IF p = "mount" THEN Len(children) ELSE aborted
  /\ focus' = IF p = "mount" THEN <<children[1], children[Len(children)], "body">> ELSE focus
  /\ observed' = targets /\ widths' = size
  /\ visible' = [i \in 1..(IF p = "mount" THEN 3 ELSE 4) |->
                    \E j \in 1..Len(children) : children[j] = Nodes[i]]

Next ==
  \/ (phase = "start" /\ Sample("mount", <<"a", "b", "p">>, <<"a", "b", "p">>, <<80, 90, 100>>))
  \/ (phase = "mount" /\ Sample("hide", <<"a", "p", "c">>, <<"c">>, <<80, 100, 100>>))
  \/ (phase = "hide" /\ Sample("reveal", Nodes, <<"b">>, <<80, 90, 100, 100>>))
  \/ (phase = "reveal" /\ Sample("resize", Nodes, <<>>, <<110, 90, 100, 100>>))
  \/ (phase = "resize" /\ Sample("unmount", <<>>, <<>>, <<>>))

Spec == Init /\ [][Next]_vars

\* @ref LLP 0416#b1
FragmentLifetime ==
  phase # "start" =>
    /\ aborted = 3 /\ focus = <<"a", "p", "body">>
    /\ same = (phase # "unmount") /\ clear = ~same
    /\ delivered = (CASE phase = "mount" -> <<"a", "b", "p">>
                       [] phase = "hide" -> <<"a", "p", "c">>
                       [] phase = "unmount" -> <<>>
                       [] OTHER -> <<"a", "b", "p", "c">>)

\* @ref LLP 0416#b2
BrowserLayout ==
  phase # "start" =>
    /\ advanced
    /\ visible = (CASE phase = "unmount" -> <<FALSE, FALSE, FALSE, FALSE>>
                     [] phase = "mount" -> <<TRUE, TRUE, TRUE>>
                     [] phase = "hide" -> <<TRUE, FALSE, TRUE, TRUE>>
                     [] OTHER -> <<TRUE, TRUE, TRUE, TRUE>>)
    /\ widths = (CASE phase = "unmount" -> <<>>
                    [] phase = "mount" -> <<80, 90, 100>>
                    [] phase = "hide" -> <<80, 100, 100>>
                    [] OTHER -> <<IF phase = "resize" THEN 110 ELSE 80, 90, 100, 100>>)
    /\ observed = (CASE phase = "mount" -> <<"a", "b", "p">>
                      [] phase = "hide" -> <<"c">>
                      [] phase = "reveal" -> <<"b">>
                      [] OTHER -> <<>>)
====
