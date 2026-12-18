---- MODULE LifetimeHistory ----
EXTENDS Naturals, Sequences
CONSTANT End
H == INSTANCE LifetimeEnvironment
VARIABLES step, rows, lost, cache, draft, shell, visible, reset, error,
          boundary, retired, body, citations, printed
vars == <<step, rows, lost, cache, draft, shell, visible, reset, error,
          boundary, retired, body, citations, printed>>

A == H!Key("-")
B == H!Key("")
C == H!Key("c")
Item(key, token) == H!Child(key,"direct",token)
List(owner, children) == H!Frame(owner,"root",FALSE,children)
Empty == List(1, <<>>)
\* First two rows reorder, A leaves the window then returns. A keyed
\* error reset replaces the parent on the last turn. Tokens are observed
\* independently of the keyed cache of user-edited text.
Requested(i) ==
  CASE i = 1 -> List(1, <<Item(A,1), Item(B,2)>>)
    [] i = 2 -> List(1, <<Item(B,2), Item(A,1)>>)
    [] i = 3 -> List(1, <<Item(B,2), Item(C,3)>>)
    [] i \in {4,5} -> List(1, <<Item(A,4), Item(B,2)>>)
    [] i = 6 -> Empty
    [] OTHER -> List(2, <<Item(A,5), Item(B,6)>>)

Screen(key,owner,latest,pending,view,id) ==
  [key |-> key, owner |-> owner, latest |-> latest, pending |-> pending,
    screen |-> [view |-> view, identity |-> id]]
Start == Screen(H!NoKey,0,0,0,"empty",0)
\* A hidden urgent primary at request 2. A - B - A key return at
\* requests 3 and 4. The old wake cannot service the new A.
Phases == <<"ready","urgent","ready","transition","wake","wake","ready">>
Origins == <<1,2,3,4,2,4,7>>
Screens == <<
  Screen(A,1,1,0,"content",1), Screen(A,1,2,2,"fallback",1),
  Screen(B,3,3,0,"content",2), Screen(A,4,4,4,"fallback",0),
  Screen(A,4,4,4,"fallback",0), Screen(A,4,4,0,"content",3),
  Screen(A,4,7,0,"content",3)>>
Init ==
  /\ step = 0 /\ rows = <<Empty>> /\ lost = {}
  /\ cache = "" /\ draft = "" /\ shell = 1 /\ visible = TRUE
  /\ error = FALSE /\ reset = 0
  /\ boundary = Start /\ retired = {}
  /\ body = 0 /\ citations = 0 /\ printed = FALSE

Next ==
  /\ step < End
  /\ LET i == step + 1
         next == Requested(i)
         current == rows[Len(rows)]
         screen == Screens[i]
     IN /\ step' = i
        /\ rows' = Append(rows, next)
        /\ lost' = lost \cup (H!Live(current) \ H!Live(next))
        /\ cache' = IF i = 1 THEN "saved" ELSE cache
        /\ draft' = IF i = 1 THEN "edit" ELSE IF screen.key = boundary.key THEN draft ELSE ""
        /\ shell' = shell
        /\ visible' = (i # 2)
        /\ error' = (i = 6)
        /\ reset' = IF error THEN reset + 1 ELSE reset
        /\ boundary' = screen
        /\ retired' = IF screen.owner # boundary.owner
                        THEN retired \cup ({boundary.screen.identity} \ {0}) ELSE retired
        /\ body' \in {body,2}
        /\ citations' \in {citations,2}
        /\ printed' = (body' = 2 /\ citations' = 2 /\ visible' /\ ~error')
Spec == Init /\ [][Next]_vars

\* @ref LLP 0452#b1
KeyTags == Init =>
  LET plain == H!Frame(1,"root",TRUE,<<Item(H!NoKey,1)>>)
      dash == List(1,<<Item(A,2)>>)
      gap == List(1,<<H!Hole, Item(H!NoKey,1)>>)
      lazy == H!Frame(1,"root",TRUE,<<H!Child(H!NoKey,"lazy",1)>>)
  IN /\ H!NoKey # A /\ A # B /\ H!NoKey # B
     /\ H!History(<<gap,plain,lazy,plain,dash>>)
     /\ ~H!History(<<gap,List(1,plain.children)>>)
     /\ ~H!History(<<lazy,plain>>)
     /\ ~H!History(<<plain,[plain EXCEPT !.target = "other"]>>)
     /\ ~H!History(<<dash,[dash EXCEPT !.parent = 2]>>)
     /\ ~H!History(<<dash,Empty,dash>>)
     /\ ~H!History(<<List(1, <<Item(A,1), Item(A,2)>>)>>)

\* @ref LLP 0452#b2
RetirementHistory ==
  /\ H!History(rows)
  /\ lost = (UNION {H!Live(rows[i]) : i \in DOMAIN rows}) \ H!Live(rows[Len(rows)])

\* @ref LLP 0452#b3
ReplacementWord ==
  [][step' # step => H!Boundary(boundary, boundary', retired, Phases[step'], Origins[step'])]_vars

\* @ref LLP 0452#b4
LibraryPolicy ==
  /\ IF step \in {0,6} THEN TRUE
     ELSE LET items == rows[Len(rows)].children
              ids == CASE step = 2 -> <<B,A>> [] step = 3 -> <<B,C>> [] OTHER -> <<A,B>>
          IN [j \in DOMAIN items |-> items[j].key] = ids
  /\ shell = 1
  /\ draft = (IF step \in {1,2} THEN "edit" ELSE "")
  /\ (step > 0 => cache = "saved")
  /\ (printed => body = 2 /\ citations = 2 /\ visible /\ ~error)
  /\ (step = 2 => ~visible /\ H!Live(rows[3]) = {1,2})
  /\ (step = 6 => error /\ H!Live(rows[7]) = {})
  /\ (step = 7 => reset = 1 /\ rows[8].parent = 2 /\ ~error)
====
