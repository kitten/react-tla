---------------------- MODULE FlightConstructorValues ----------------------
EXTENDS Sequences

BlobValue(typ, bytes) == <<"blob", typ, bytes>>
FileValue(typ, bytes) == <<"file", typ, bytes>>
StringValue(s) == <<"string", s>>

RECURSIVE Flatten(_)
Flatten(xs) == IF xs = <<>> THEN <<>> ELSE Head(xs) \o Flatten(Tail(xs))
=============================================================================
