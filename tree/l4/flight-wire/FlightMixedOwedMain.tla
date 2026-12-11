-------------------------- MODULE FlightMixedOwedMain --------------------------
CONSTANT Repeatable
VARIABLES pos, rows, written, closed, read, eof, defs, buf, wi, latched, loop,
          cursors, sites, attached, served

MainRun == INSTANCE FlightMixedOwed WITH Main <- TRUE
Spec == MainRun!Spec

\* @ref LLP 0156#b41 @invariant INV-MIXEDOWEDMAIN
OwedSafety == MainRun!OwedSafety

\* @ref LLP 0156#b41
EventuallyInitialized == MainRun!EventuallyInitialized
=============================================================================
