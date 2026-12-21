---- MODULE FirstPublication ----
EXTENDS Naturals, Sequences
CONSTANT Triples

VARIABLES chosen, turn, A_observation, B_observation, C_observation, E_placed, E_mounted, E_stage,
    E_cause, E_kinds, E_deps, E_previous, E_installed, E_layout, E_passives, F_published,
    F_refValue, F_window, G_visible, H_view, H_steps, I_phase, I_commits, I_layouts, I_owed,
    I_passive, I_tree, I_finished, J_placed, J_kind, J_ctx, J_above, J_shown, J_earlier, J_reading,
    J_revised, K_observation, N_observation, O_published, Q_requests, Q_acknowledged, Q_value,
    Q_calculations, R_requests, R_visible, R_attached, R_phase, R_callbacks, R_painted, R_retired,
    S_observation, T_observation, V_visible, W_screen, W_ticket, W_window, W_events, W_painted

AddCall(x,y) == x+y.id
Identity(x) == x
AddValue(x,y) == x+y

A == INSTANCE ActivityContract WITH MaxDepth <- 1, MaxChanges <- 1, Changes <- {1}, observation <-
    A_observation
B == INSTANCE ErrorBoundariesContract WITH MaxDepth <- 1, Values <- {1}, observation <-
    B_observation
C == INSTANCE ChildReconcileContract WITH Keys <- {"k"}, Kinds <- {"t"}, MaxChildren <- 1,
    observation <- C_observation
E == INSTANCE EffectsContract WITH MaxSlots <- 1, MaxDep <- 1, placed <- E_placed, mounted <-
    E_mounted, stage <- E_stage, cause <- E_cause, kinds <- E_kinds, deps <- E_deps, previous <-
    E_previous, installed <- E_installed, layout <- E_layout, passives <- E_passives
F == INSTANCE EffectsRefsContract WITH published <- F_published, refValue <- F_refValue, window <-
    F_window
G == INSTANCE ContextPropagationContract WITH visible <- G_visible
H == INSTANCE HydrationContract WITH Regions <- {1}, MaxSteps <- 3, view <- H_view, steps <- H_steps
I == INSTANCE CommitPhaseContract WITH MaxTreeSize <- 1, NodeIds <- {1}, phase <- I_phase, commits
    <- I_commits, layouts <- I_layouts, owed <- I_owed, passive <- I_passive, tree <- I_tree,
    finished <- I_finished
J == INSTANCE ContextContract WITH MaxFibers <- 2, Contexts <- {1}, InitialContext <- 1, Values <-
    {0,1}, DefaultValue <- 0, placed <- J_placed, kind <- J_kind, ctx <- J_ctx, above <- J_above,
    shown <- J_shown, earlier <- J_earlier, reading <- J_reading, revised <- J_revised
K == INSTANCE StrictModeContract WITH MaxEffects <- 1, Values <- {0,1}, observation <- K_observation
N == INSTANCE ExternalStoreContract WITH Snapshots <- {1}, Subscriptions <- {1}, observation <-
    N_observation
O == INSTANCE ExternalStoresContract WITH Snapshots <- {1}, published <- O_published
Q == INSTANCE UpdateQueueContract WITH InitialValue <- 0, Apply <- AddCall, requests <- Q_requests,
    acknowledged <- Q_acknowledged, value <- Q_value, calculations <- Q_calculations
R == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 1, requests <- R_requests,
    visible <- R_visible, attached <- R_attached, phase <- R_phase, callbacks <- R_callbacks,
    painted <- R_painted, retired <- R_retired
S == INSTANCE SuspenseContract WITH Identities <- {1}, observation <- S_observation
T == INSTANCE TransitionsContract WITH Values <- {1}, Requests <- {1}, MaxCallbackCount <- 1,
    MaxOptimisticLength <- 1, WaitingQueueLength <- 1, observation <- T_observation
U == INSTANCE UseReducerContract WITH Initialize <- Identity, Reduce <- AddValue
V == INSTANCE SuspenseTransitionsContract WITH visible <- V_visible
W == INSTANCE RenderCommitContract WITH screen <- W_screen, ticket <- W_ticket, window <- W_window,
    events <- W_events, painted <- W_painted

\* The frame-only pairs from LLP 0468. The gate compares them with the matrix.
Pairs == {
    {"A","G"}, {"A","H"}, {"A","J"}, {"A","N"}, {"A","O"}, {"A","T"}, {"B","G"},
    {"B","H"}, {"B","I"}, {"B","J"}, {"B","N"}, {"B","O"}, {"B","Q"}, {"B","W"},
    {"C","G"}, {"C","H"}, {"C","I"}, {"C","J"}, {"C","N"}, {"C","O"}, {"C","Q"},
    {"C","T"}, {"C","W"}, {"E","G"}, {"E","H"}, {"E","J"}, {"E","N"}, {"E","O"},
    {"E","Q"}, {"E","T"}, {"F","G"}, {"F","H"}, {"F","J"}, {"F","N"}, {"F","O"},
    {"F","Q"}, {"F","T"}, {"G","H"}, {"G","I"}, {"G","K"}, {"G","N"}, {"G","O"},
    {"G","Q"}, {"G","S"}, {"G","T"}, {"G","U"}, {"G","V"}, {"H","I"}, {"H","J"},
    {"H","K"}, {"H","O"}, {"H","Q"}, {"H","R"}, {"H","S"}, {"H","T"}, {"H","U"},
    {"H","V"}, {"H","W"}, {"I","J"}, {"I","N"}, {"I","O"}, {"I","S"}, {"I","T"},
    {"I","V"}, {"J","K"}, {"J","O"}, {"J","S"}, {"J","T"}, {"J","U"}, {"J","V"},
    {"K","Q"}, {"K","T"}, {"N","S"}, {"N","T"}, {"N","U"}, {"N","W"}, {"O","Q"},
    {"O","S"}, {"O","T"}, {"O","U"}, {"Q","S"}, {"S","W"}, {"T","U"}, {"T","W"},
    {"V","W"}
}
Partners(p) == {q \in UNION Pairs : \A i \in p : {i,q} \in Pairs}
Triangles == UNION {{p \cup {q} : q \in Partners(p)} : p \in Pairs}

Init == chosen \in (IF Triples THEN Triangles ELSE Pairs)
        /\ turn = 0
        /\ A_observation = 0
        /\ B!Init
        /\ C!Init
        /\ E!Init
        /\ F!Init
        /\ G!Init
        /\ H!Init
        /\ I!Init
        /\ J!Init
        /\ K!Init
        /\ N_observation = 0
        /\ O!Init
        /\ Q!Init
        /\ R!Init
        /\ S_observation = 0
        /\ T_observation = 0
        /\ V!Init
        /\ W!Init

AFrame == UNCHANGED <<A_observation>>
AStep ==
    IF "A" \in chosen THEN
       IF turn = 2 THEN (A!Display(<<"visible">>,TRUE) /\ AFrame) ELSE (AFrame)
    ELSE AFrame

BFrame == UNCHANGED <<B_observation>>
BStep ==
    IF "B" \in chosen THEN
       IF turn = 2 THEN (B!Offer(B!Event("fault",<<<<"handles">>,<<<<"fallback",1>>>>,<<"caught",1>>>>))) ELSE (BFrame)
    ELSE BFrame

CFrame == UNCHANGED <<C_observation>>
CStep ==
    IF "C" \in chosen THEN
       IF turn = 2 THEN (C!Offer(C!Event(<<>>,<<<<"k","t">>>>,<<<<<<"k","t">>,1>>>>,<<1>>,<<>>))) ELSE (CFrame)
    ELSE CFrame

EFrame == UNCHANGED <<E_placed, E_mounted, E_stage, E_cause, E_kinds, E_deps, E_previous,
    E_installed, E_layout, E_passives>>
EStep ==
    IF "E" \in chosen THEN
       IF turn = 3 THEN (E!Passive) ELSE
       (IF turn = 2 THEN (E!Mount(<<1>>)) ELSE
       (IF turn = 1 THEN (E!Place(<<"layout">>)) ELSE (EFrame)))
    ELSE EFrame

FFrame == UNCHANGED <<F_published, F_refValue, F_window>>
FStep ==
    IF "F" \in chosen THEN
       IF turn = 3 THEN (F!Finish) ELSE
       (IF turn = 2 THEN (F!Publish("host")) ELSE (FFrame))
    ELSE FFrame

GFrame == UNCHANGED <<G_visible>>
GStep ==
    IF "G" \in chosen THEN
       IF turn = 2 THEN (G!Publish([id |-> 1,providers |-> <<1>>,owners |-> <<1>>,readings |-> <<1>>])) ELSE (GFrame)
    ELSE GFrame

HFrame == UNCHANGED <<H_view, H_steps>>
HStep ==
    IF "H" \in chosen THEN
       IF turn = 2 THEN (H!Offer(H_view,H!Request("settle",1),H_view') /\ H_steps' = H_steps+1) ELSE
       (IF turn = 1 THEN (H!Offer(H_view,H!Request("reuse",1),H_view') /\ H_steps' = H_steps+1) ELSE
       (IF turn = 0 THEN (H!Offer(H_view,H!Request("begin",1),H_view') /\ H_steps' = H_steps+1) ELSE (HFrame)))
    ELSE HFrame

IFrame == UNCHANGED <<I_phase, I_commits, I_layouts, I_owed, I_passive, I_tree, I_finished>>
IStep ==
    IF "I" \in chosen THEN
       IF turn = 3 THEN (I!Layout) ELSE
       (IF turn = 2 THEN (I!Mutate) ELSE
       (IF turn = 1 THEN (I!Begin(<<1>>,FALSE)) ELSE (IFrame)))
    ELSE IFrame

JFrame == UNCHANGED <<J_placed, J_kind, J_ctx, J_above, J_shown, J_earlier, J_reading, J_revised>>
JStep ==
    IF "J" \in chosen THEN
       IF turn = 2 THEN (J!Publish(<<1,0>>)) ELSE
       (IF turn = 1 THEN (J!Place(<<"provider","consumer">>,<<1,1>>,<<0,1>>)) ELSE (JFrame))
    ELSE JFrame

KFrame == UNCHANGED <<K_observation>>
KStep ==
    IF "K" \in chosen THEN
       IF turn = 2 THEN (K!Offer(K!Event(FALSE,FALSE,"mount",1,<<>>,<<>>,<<<<"render",1>>,<<"publish",1>>>>,K!NoWindow))) ELSE (KFrame)
    ELSE KFrame

NFrame == UNCHANGED <<N_observation>>
NStep ==
    IF "N" \in chosen THEN
       IF turn = 2 THEN (N!Hydrated(1,1,1,TRUE,<<1>>) /\ NFrame) ELSE (NFrame)
    ELSE NFrame

OFrame == UNCHANGED <<O_published>>
OStep ==
    IF "O" \in chosen THEN
       IF turn = 2 THEN (O!Publish([id |-> 1,values |-> <<1,1>>])) ELSE (OFrame)
    ELSE OFrame

QFrame == UNCHANGED <<Q_requests, Q_acknowledged, Q_value, Q_calculations>>
QStep ==
    IF "Q" \in chosen THEN
       IF turn = 2 THEN (Q!Publish({1},2,<<>>)) ELSE
       (IF turn = 1 THEN (Q!Submit([id |-> 1],1,{})) ELSE (QFrame))
    ELSE QFrame

RFrame == UNCHANGED <<R_requests, R_visible, R_attached, R_phase, R_callbacks, R_painted,
    R_retired>>
RStep ==
    IF "R" \in chosen THEN
       IF turn = 4 THEN (R!Paint) ELSE
       (IF turn = 3 THEN (R!Layout(<<>>,FALSE)) ELSE
       (IF turn = 2 THEN (R!Publication([id |-> 1,applied |-> {},children |-> <<>>,context |-> 0,contextReads |-> <<0,0>>,storeReads |-> <<1,1>>],<<>>) ) ELSE (RFrame)))
    ELSE RFrame

SFrame == UNCHANGED <<S_observation>>
SStep ==
    IF "S" \in chosen THEN
       IF turn = 2 THEN (S!ShowContent(S!Empty,S!Content(1),TRUE,1) /\ SFrame) ELSE (SFrame)
    ELSE SFrame

TFrame == UNCHANGED <<T_observation>>
TStep ==
    IF "T" \in chosen THEN
       IF turn = 2 THEN (T!Pending({1},{1},{1}) /\ TFrame) ELSE (TFrame)
    ELSE TFrame

UStep ==
    IF "U" \in chosen THEN
       IF turn = 2 THEN (U!Dispatch("event",0,<<1>>,1,1,1) /\ TRUE) ELSE (TRUE)
    ELSE TRUE

VFrame == UNCHANGED <<V_visible>>
VStep ==
    IF "V" \in chosen THEN
       IF turn = 2 THEN (V!Publish(V!Frame("content",1,1,FALSE,0,10,10,FALSE),"transition",TRUE)) ELSE (VFrame)
    ELSE VFrame

WFrame == UNCHANGED <<W_screen, W_ticket, W_window, W_events, W_painted>>
WStep ==
    IF "W" \in chosen THEN
       IF turn = 4 THEN (W!Paint) ELSE
       (IF turn = 3 THEN (W!Layout(<<>>,FALSE)) ELSE
       (IF turn = 2 THEN (W!Mutation(<<>>)) ELSE
       (IF turn = 1 THEN (W!Begin([id |-> 1,values |-> <<1>>])) ELSE (WFrame))))
    ELSE WFrame

Next == /\ turn < 5
        /\ turn' = turn + 1
        /\ UNCHANGED chosen
        /\ AStep
        /\ BStep
        /\ CStep
        /\ EStep
        /\ FStep
        /\ GStep
        /\ HStep
        /\ IStep
        /\ JStep
        /\ KStep
        /\ NStep
        /\ OStep
        /\ QStep
        /\ RStep
        /\ SStep
        /\ TStep
        /\ UStep
        /\ VStep
        /\ WStep

\* @ref LLP 0468#b1
CanFinish ==
  IF turn = 5 THEN ~ENABLED Next
  ELSE ENABLED (Next /\ turn' = turn + 1 /\ chosen' = chosen)

\* @ref LLP 0468#b1
PublishedQueue ==
  "Q" \in chosen /\ turn >= 3 => Q_value = 1 /\ Q_acknowledged = {1}

\* Expect the offered state at its own cut, including prefixes and completion.
\* The stateless A/N/S/T/U calls are observations, not state updates.
Offered(p) == p \in chosen /\ turn >= 3
Prepared(p) == p \in chosen /\ turn >= 2

\* @ref LLP 0468#b1
EndpointCut ==
  /\ turn \in 0..5
  /\ chosen \in (IF Triples THEN Triangles ELSE Pairs)
  /\ IF Offered("B") THEN B_observation = B!Event("fault",
         <<<<"handles">>, <<<<"fallback", 1>>>>, <<"caught", 1>>>>) ELSE B!Init
  /\ IF Offered("C") THEN C_observation = C!Event(<<>>, <<<<"k","t">>>>,
         <<<<<<"k","t">>,1>>>>, <<1>>, <<>>) ELSE C!Init
  /\ IF Prepared("E")
     THEN /\ E_placed /\ E_kinds = <<"layout">>
          /\ E_mounted = (turn >= 3)
          /\ E_stage = (CASE turn = 2 -> "open" [] turn = 3 -> "layout" [] OTHER -> "settled")
          /\ E_deps = (IF turn = 2 THEN <<0>> ELSE <<1>>)
          /\ E_previous = E_deps /\ E_cause = (IF turn = 2 THEN "none" ELSE "mount")
          /\ E_layout = (IF turn = 2 THEN <<0,0>> ELSE <<2,0>>)
          /\ E_installed = <<turn >= 3>> /\ E_passives = <<0,0>>
     ELSE E!Init
  /\ IF Offered("F")
     THEN /\ F_published = "host"
          /\ F_refValue = (IF turn = 3 THEN "clear" ELSE "host")
          /\ F_window = (IF turn = 3 THEN "await-layout" ELSE "settled")
     ELSE F!Init
  /\ IF Offered("G")
     THEN G_visible = [id |-> 1, providers |-> <<1>>, owners |-> <<1>>, readings |-> <<1>>]
     ELSE G!Init
  /\ LET n == IF "H" \notin chosen THEN 0 ELSE IF turn < 3 THEN turn ELSE 3
         start == H!Initial({1})
     IN /\ H_steps = n
        /\ H_view = CASE n = 0 -> start
                      [] n = 1 -> [start EXCEPT !.working = 1]
                      [] n = 2 -> [start EXCEPT !.working = 1, !.result = "server"]
                      [] OTHER -> [start EXCEPT !.ready = {1}, !.published.ready = {1}]
  /\ IF Prepared("I")
     THEN /\ I_tree = <<1>> /\ ~I_passive /\ I_owed = 0 /\ I_commits = 1
          /\ I_finished = (turn >= 4) /\ I_layouts = (IF turn >= 4 THEN 1 ELSE 0)
          /\ I_phase = (CASE turn = 2 -> "before-mutation" [] turn = 3 -> "mutation" [] OTHER -> "idle")
     ELSE I!Init
  /\ IF Prepared("J")
     THEN /\ J_placed /\ J_kind = <<"provider","consumer">> /\ J_ctx = <<1,1>>
          /\ J_above = <<{}, {1}>> /\ J_earlier = <<0,0>>
          /\ J_shown = (IF turn = 2 THEN <<0,0>> ELSE <<1,0>>)
          /\ J_reading = (IF turn = 2 THEN <<0,0>> ELSE <<0,1>>)
          /\ J_revised = <<FALSE, turn >= 3>>
     ELSE J!Init
  /\ IF Offered("K") THEN K_observation = K!Event(FALSE, FALSE, "mount", 1, <<>>, <<>>,
         <<<<"render",1>>, <<"publish",1>>>>, K!NoWindow) ELSE K!Init
  /\ IF Offered("O") THEN O_published = [id |-> 1, values |-> <<1,1>>] ELSE O!Init
  /\ IF Prepared("Q")
     THEN /\ Q_requests = <<Q!Entry([id |-> 1], <<>>, {1})>> /\ Q_calculations = {}
          /\ (turn = 2 => Q_value = 0 /\ Q_acknowledged = {})
     ELSE Q!Init
  /\ IF Offered("R")
     THEN /\ R_visible = [id |-> 1, applied |-> {}, children |-> <<>>, context |-> 0,
                            contextReads |-> <<0,0>>, storeReads |-> <<1,1>>]
          /\ R_requests = <<>> /\ R_attached = {} /\ R_retired = {}
          /\ R_phase = (IF turn = 3 THEN "layout" ELSE "settled")
          /\ R_painted = (IF turn = 5 THEN 1 ELSE 0) /\ R_callbacks = <<>>
     ELSE R!Init
  /\ IF Offered("V") THEN V_visible = V!Frame("content", 1, 1, FALSE, 0, 10, 10, FALSE) ELSE V!Init
  /\ IF Prepared("W")
     THEN /\ W_ticket = [id |-> 1, values |-> <<1>>]
          /\ W_screen = (IF turn = 2 THEN W!Empty ELSE W_ticket)
          /\ W_window = (CASE turn = 2 -> "mutation" [] turn = 3 -> "layout" [] OTHER -> "idle")
          /\ W_painted = (IF turn = 5 THEN 1 ELSE 0) /\ W_events = <<>>
     ELSE W!Init
====
