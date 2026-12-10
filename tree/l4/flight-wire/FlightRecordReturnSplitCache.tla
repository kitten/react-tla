-------------------- MODULE FlightRecordReturnSplitCache --------------------
EXTENDS FlightRecordReturnSplitDemand

\* This history variable is determined by the concrete state. CacheInit
\* sets it to the QS image. CacheNext recomputes each part unless all its
\* inputs are unchanged, so adding image neither removes concrete steps
\* nor introduces any. Cached checks the same certificate as QS.
VARIABLE image

ProducerImage ==
  [it |-> YIt, nid |-> YNid, debt |-> YDebt, dd |-> YDd, q |-> YQ,
   wr |-> YWire, closed |-> YClosed]
ClientImage ==
  [rd |-> Len(dec), chunk |-> DChunk, cells |-> DCells, wi |-> Min(cw, NItems),
   ri |-> cr, objs |-> alloc, bad |-> cbad, tc |-> DDone, wch |-> wst,
   wrefs |-> DWrefs, xch |-> DXch, tval |-> tobj]

CacheInit == DInit /\ image = [producer |-> ProducerImage, client |-> ClientImage]
CacheNext ==
  /\ SplitNext
  /\ image' =
       [producer |-> IF UNCHANGED <<reg, Out, closed>>
                     THEN image.producer ELSE ProducerImage',
        client |-> IF UNCHANGED <<dec, chk, cl, cw, cr, alloc, cbad, wst, tobj>>
                   THEN image.client ELSE ClientImage']
CacheSpec == CacheInit /\ [][CacheNext]_<<dvars, image>>

Cached == INSTANCE FlightRecordReturnSplitCertificate WITH
          it <- image.producer.it, nid <- image.producer.nid, debt <- image.producer.debt,
          dd <- image.producer.dd, q <- image.producer.q, wire <- image.producer.wr,
          closed <- image.producer.closed,
          rd <- image.client.rd, chunk <- image.client.chunk, cells <- image.client.cells,
          wi <- image.client.wi, ri <- image.client.ri, objs <- image.client.objs,
          bad <- image.client.bad, tc <- image.client.tc, wch <- image.client.wch,
          wrefs <- image.client.wrefs, xch <- image.client.xch, tval <- image.client.tval

\* @ref LLP 0153#b11
CacheRefines == Cached!SSpec
\* @ref LLP 0153#b11
CacheReservation == Cached!SReservation
\* @ref LLP 0153#b11
CacheDoneCell == Cached!SDoneCell
\* @ref LLP 0153#b11
CacheWriterReady == Cached!SWriterReady
\* @ref LLP 0153#b11
CacheDefsReady == Cached!SDefsReady
\* @ref LLP 0153#b11
CacheCellIdentity == Cached!SCellIdentity
=============================================================================
