---- MODULE FlightDiagnosticAdapters ----
EXTENDS Naturals, Sequences

VARIABLES pin, dev, browser, restricted, badgeKind, diagnostic, step, sideBytes, attached, checked, warnings, methods, result
vars == <<pin, dev, browser, restricted, badgeKind, diagnostic, step, sideBytes, attached, checked, warnings, methods, result>>

Inputs(b, p, d, r) ==
  /\ b \in BOOLEAN /\ p \in BOOLEAN /\ d \in BOOLEAN /\ r \in BOOLEAN

Init ==
  /\ Inputs(browser, pin, dev, restricted)
  /\ diagnostic = "none" /\ badgeKind = "none"
  /\ step = 0 /\ sideBytes = dev /\ attached = FALSE /\ checked = FALSE
  /\ warnings = 0 /\ methods = <<>> /\ result = "pending"

Next ==
  /\ step < 4 /\ step' = step + 1
  /\ LET main == step \in {0,2}
         replay == step >= 2
     IN /\ attached' = dev
        /\ result' = IF main /\ dev THEN "pending" ELSE "ready"
        /\ methods' = IF ~main /\ replay /\ sideBytes THEN <<"log","info","assert","dir">> ELSE <<>>
        /\ warnings' = IF main /\ dev /\ restricted /\ ~checked THEN warnings + 1 ELSE warnings
        /\ badgeKind' = IF ~main /\ replay /\ sideBytes THEN (IF browser THEN "css" ELSE "ansi") ELSE "none"
        /\ diagnostic' = IF main /\ dev /\ restricted THEN (IF browser THEN "browser" ELSE "node") ELSE diagnostic
        /\ checked' = (checked \/ (dev /\ main))
  /\ UNCHANGED <<pin, dev, browser, restricted, sideBytes>>

Spec == Init /\ [][Next]_vars

\* @ref LLP 0411#b4
ConsoleDelivery ==
  /\ methods = (IF dev /\ step = 4 THEN <<"log","info","assert","dir">> ELSE <<>>)
  /\ badgeKind = (IF methods = <<>> THEN "none" ELSE IF browser THEN "css" ELSE "ansi")

\* @ref LLP 0411#b5
DebugAdapter ==
  /\ \A b, p, d, r \in BOOLEAN : Inputs(b, p, d, r)
  /\ step \in 0..4
  /\ (ENABLED Next) = (step < 4)
  /\ ~ENABLED (Next /\ (step' # step + 1 \/
       <<browser',pin',dev',restricted'>> # <<browser,pin,dev,restricted>>))
  /\ checked = (step > 0 /\ dev)
  /\ (step = 0 => ~attached /\ result = "pending")
  /\ sideBytes = dev
  /\ (step > 0 => attached = dev)
  /\ diagnostic = (IF warnings = 0 THEN "none" ELSE IF browser THEN "browser" ELSE "node")
  /\ warnings = (IF step > 0 /\ dev /\ restricted THEN 1 ELSE 0)
  /\ (step > 0 => result = (IF dev /\ step % 2 = 1 THEN "pending" ELSE "ready"))
====
