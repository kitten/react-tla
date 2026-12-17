---- MODULE FlightFileMetadata ----
\* React bd1b10d8245dafb4aa78bd459ea546464fd0faa0.
\* File bytes and MIME travel. The authored name and lastModified do not.
\* The receiver records both, and supplies name "blob" plus a fresh clock token.
EXTENDS Naturals

CONSTANTS Budget, Focus

Profiles == {"authored", "other"}
Edge == {"authored"}
Cases == IF Focus = "all" THEN Profiles ELSE Edge

AuthoredName(profile) == IF profile = "authored" THEN "authored.txt" ELSE "other.txt"
AuthoredTime(profile) == IF profile = "authored" THEN "t123" ELSE "t456"
Bytes(profile) == IF profile = "authored" THEN "bytesA" ELSE "bytesA"
Mime == "text/plain"

NameImpl == "blob"
ClockImpl == "generated"
BytesImpl == TRUE
RetainImpl == TRUE

VARIABLES remaining, seen, profile, receivedName, receivedTime, bytes, mime,
  authoredName, authoredTime
vars == <<remaining, seen, profile, receivedName, receivedTime, bytes, mime,
  authoredName, authoredTime>>

Init ==
  /\ remaining = Budget
  /\ seen = FALSE
  /\ profile = "none"
  /\ receivedName = "none"
  /\ receivedTime = "none"
  /\ bytes = "none"
  /\ mime = "none"
  /\ authoredName = "none"
  /\ authoredTime = "none"

Probe ==
  \E name \in Cases :
    /\ seen' = TRUE
    /\ profile' = name
    /\ receivedName' = NameImpl
    /\ receivedTime' = ClockImpl
    /\ bytes' = IF BytesImpl THEN Bytes(name) ELSE "lost"
    /\ mime' = IF BytesImpl THEN Mime ELSE "lost"
    /\ authoredName' = IF RetainImpl THEN AuthoredName(name) ELSE "dropped"
    /\ authoredTime' = IF RetainImpl THEN AuthoredTime(name) ELSE "dropped"

Next == remaining > 0 /\ remaining' = remaining - 1 /\ Probe
Spec == Init /\ [][Next]_vars

\* @ref LLP 0245#b3 @invariant INV-FILEMETA
ReceiverName ==
  ~seen \/ (receivedName = "blob" /\ receivedName # authoredName)

\* @ref LLP 0245#b3 @invariant INV-FILEMETA
ReceiverClock ==
  ~seen \/ (receivedTime = "generated" /\ receivedTime # authoredTime)

\* @ref LLP 0245#b3 @invariant INV-FILEMETA
PayloadKept ==
  ~seen \/ (bytes = Bytes(profile) /\ mime = Mime)

\* @ref LLP 0245#b3 @invariant INV-FILEMETA
AuthoredRetained ==
  ~seen \/ (authoredName = AuthoredName(profile) /\ authoredTime = AuthoredTime(profile))
====
