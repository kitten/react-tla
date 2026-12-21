---- MODULE DOMHints ----
EXTENDS Naturals, Sequences

\* One global document, initially empty. "-" denotes absence, "" a string.
Hint(api, url, dest, cors, options) ==
  [api |-> api, url |-> url, dest |-> dest, cors |-> cors, options |-> options]

APIs == {"preconnect", "prefetchDNS", "preinit", "preinitModule", "preload", "preloadModule"}
Plain(api, url) ==
  Hint(api, url, IF api \in {"preinit", "preload"} THEN "script" ELSE "-",
       "-", IF api \in {"preinit", "preload"} THEN "plain" ELSE "-")
Rich(api, dest) == Hint(api, "a", dest, "use-credentials", "rich")

Calls ==
  {Plain(api, url) : api \in APIs, url \in {"a", "b", "", "number"}}
  \cup {
    Hint("preconnect", "a", "-", "anonymous", "plain"),
    Hint("preconnect", "a", "-", "other", "plain"),
    Hint("preconnect", "a", "-", "number", "plain"),
    Rich("preconnect", "-"),
    Hint("prefetchDNS", "a", "-", "anonymous", "plain"),
    Hint("prefetchDNS", "a", "-", "-", "null"),
    Hint("preinit", "a", "-", "-", "-"),
    Hint("preinit", "a", "font", "-", "plain"),
    Hint("preinit", "a", "style", "number", "bad"),
    Rich("preinit", "style"), Rich("preinit", "script"),
    Hint("preinitModule", "a", "worker", "-", "plain"),
    Hint("preinitModule", "a", "script", "number", "bad"),
    Rich("preinitModule", "script"),
    Hint("preload", "a", "-", "-", "-"),
    Hint("preload", "a", "number", "-", "plain"),
    Hint("preload", "a", "", "-", "plain"),
    Hint("preload", "a", "script", "number", "bad"),
    Rich("preload", "script"), Rich("preload", "style"),
    Rich("preload", "font"), Rich("preload", "image"),
    Hint("preload", "b", "image", "use-credentials", "rich"),
    Hint("preload", "a", "image", "use-credentials", "small"),
    Hint("preloadModule", "a", "number", "number", "bad"),
    Rich("preloadModule", "script"), Rich("preloadModule", "worker"),
    Rich("preloadModule", "font")
  }

\* Independent shape inventory grouped by option layout rather than dispatcher.
BasicShape(api, url) ==
  IF api \in {"preinit", "preload"} THEN <<api, url, "script", "-", "plain">>
  ELSE <<api, url, "-", "-", "-">>
RichShapes == {
  <<"preconnect", "-">>, <<"preinit", "style">>, <<"preinit", "script">>,
  <<"preinitModule", "script">>, <<"preload", "script">>, <<"preload", "style">>,
  <<"preload", "font">>, <<"preload", "image">>, <<"preloadModule", "script">>,
  <<"preloadModule", "worker">>, <<"preloadModule", "font">>}
ShapeInventory ==
  {BasicShape(api, u) : api \in {"preconnect", "prefetchDNS", "preinit",
        "preinitModule", "preload", "preloadModule"}, u \in {"a", "b", "", "number"}}
  \cup {<<p[1], "a", p[2], "use-credentials", "rich">> : p \in RichShapes}
  \cup {<<"preconnect", "a", "-", cors, "plain">> : cors \in {"anonymous", "other", "number"}}
  \cup {<<api, "a", "-", "-", "-">> : api \in {"preinit", "preload"}}
  \cup {<<p[1], "a", p[2], "number", "bad">> : p \in {
    <<"preinit", "style">>, <<"preinitModule", "script">>,
    <<"preload", "script">>, <<"preloadModule", "number">>}}
  \cup {<<"prefetchDNS", "a", "-", "anonymous", "plain">>,
        <<"prefetchDNS", "a", "-", "-", "null">>,
        <<"preinit", "a", "font", "-", "plain">>,
        <<"preinitModule", "a", "worker", "-", "plain">>,
        <<"preload", "a", "number", "-", "plain">>,
        <<"preload", "a", "", "-", "plain">>,
        <<"preload", "b", "image", "use-credentials", "rich">>,
        <<"preload", "a", "image", "use-credentials", "small">>}

VARIABLES dev, step, call, route, outcome, prior, node
vars == <<dev, step, call, route, outcome, prior, node>>

NullDNS(c) == c.api = "prefetchDNS" /\ c.options = "null"
Method(c) ==
  CASE c.url = "number" \/ (dev /\ NullDNS(c)) -> "-"
    [] OTHER ->
       CASE c.api = "preconnect" -> "C"
         [] c.api = "prefetchDNS" -> "D"
         [] c.api = "preinit" -> IF c.dest = "style" THEN "S"
                                  ELSE IF c.dest = "script" THEN "X" ELSE "-"
         [] c.api = "preinitModule" -> IF c.dest \in {"-", "script"} THEN "M" ELSE "-"
         [] c.api = "preload" -> IF c.dest \in {"-", "number"} THEN "-" ELSE "L"
         [] OTHER -> "m"

Report(c) ==
  IF ~dev THEN "ok"
  ELSE IF NullDNS(c) THEN "throw"
  ELSE IF c.url \in {"", "number"} \/ Method(c) = "-"
       \/ (c.api = "preconnect" /\ c.cors = "number")
       \/ (c.api = "prefetchDNS" /\ c.options # "-")
       \/ c.dest \in {"", "number"}
       THEN "warn" ELSE "ok"

CrossOrigin(c) ==
  CASE c.dest = "font" -> ""
    [] OTHER -> IF c.cors = "use-credentials" THEN c.cors
                ELSE IF c.cors \in {"-", "number"} THEN "-" ELSE ""

Kind(m) ==
  CASE m = "C" -> "preconnect"
    [] m = "D" -> "dns-prefetch"
    [] m = "S" -> "stylesheet"
    [] m = "X" -> "classic"
    [] m = "M" -> "module"
    [] m = "L" -> "preload"
    [] OTHER -> "modulepreload"

\* Numeric indices in attrs: integrity, nonce, priority, type, policy,
\* media, srcset, sizes, precedence.
Blank == <<"-", "-", "-", "-", "-", "-", "-", "-", "-">>
Empty == [kind |-> "-", url |-> "-", dest |-> "-", cors |-> "-", attrs |-> Blank]
Make(c, m) ==
  LET rich == c.options \in {"rich", "small"}
      load == rich /\ m = "L"
      asset == rich /\ m \notin {"C", "D"}
      dest == IF m = "L" \/ (m = "m" /\ c.dest \notin {"script", "number"})
              THEN c.dest ELSE "-"
  IN [kind |-> Kind(m),
      url |-> IF load /\ dest = "image" THEN "-" ELSE c.url,
      dest |-> dest,
      cors |-> IF m = "D" THEN "-" ELSE CrossOrigin(c),
      attrs |-> <<IF asset THEN "hash" ELSE "-",
                  IF asset /\ m # "S" THEN "salt" ELSE "-",
                  IF asset THEN "high" ELSE "-",
                  IF load THEN "text/plain" ELSE "-",
                  IF load THEN "origin" ELSE "-",
                  IF load THEN "print" ELSE "-",
                  IF load THEN "set" ELSE "-",
                  IF load THEN (IF c.options = "small" THEN "8px" ELSE "12px") ELSE "-",
                  IF m = "S" THEN (IF rich THEN "theme" ELSE "default") ELSE "-">>]

Scripts == {"classic", "module"}
ScriptLoad(n) == (n.kind = "preload" /\ n.dest = "script")
                 \/ (n.kind = "modulepreload" /\ n.dest \in {"worker", "-"})
StyleLoad(n) == n.kind = "preload" /\ n.dest = "style"

Matches(p, n) ==
  /\ p.url = n.url
  /\ CASE n.kind \in Scripts -> p.kind \in Scripts
       [] ScriptLoad(n) -> ScriptLoad(p) \/ p.kind \in Scripts
       [] StyleLoad(n) -> StyleLoad(p) \/ p.kind = "stylesheet"
       [] n.kind = "preconnect" -> p.kind = n.kind /\ (n.cors = "-" \/ p.cors = n.cors)
       [] n.dest = "image" -> p.dest = "image" /\ p.attrs[7] = n.attrs[7] /\ p.attrs[8] = n.attrs[8]
       [] OTHER -> p.kind = n.kind /\ p.dest = n.dest

Adopt(p, n) ==
  IF p.url = n.url /\ ((n.kind \in Scripts /\ ScriptLoad(p))
                   \/ (n.kind = "stylesheet" /\ StyleLoad(p)))
  THEN [n EXCEPT !.cors = IF @ = "-" THEN p.cors ELSE @,
                 !.attrs[5] = p.attrs[5],
                 !.attrs[1] = IF n.kind \in Scripts /\ @ = "-" THEN p.attrs[1] ELSE @]
  ELSE n

Install(c, p) ==
  LET m == Method(c)
      n == Make(c, m)
  IN IF m = "-" \/ c.url = "" \/ (m = "L" /\ c.dest = "") \/ Matches(p, n)
     THEN Empty ELSE Adopt(p, n)

Init ==
  /\ dev \in BOOLEAN /\ step = 0 /\ call = Plain("preconnect", "a")
  /\ prior = Empty /\ node = Empty /\ route = "-" /\ outcome = "ok"

Next ==
  /\ step < 2
  /\ \E c \in Calls :
       /\ call' = c /\ step' = step + 1 /\ route' = Method(c)
       /\ outcome' = Report(c) /\ prior' = node /\ node' = Install(c, node)
       /\ UNCHANGED dev

Spec == Init /\ [][Next]_vars

\* Contract on a call and its preceding insertion. An empty URL can
\* reach the method even though no node may appear.
Domain(api) == step > 0 /\ call.api = api
RichArgs == call.options \in {"rich", "small"}
ExpectedCors ==
  IF call.dest = "font" \/ call.cors \in {"anonymous", "other"} THEN ""
  ELSE IF RichArgs THEN "use-credentials" ELSE "-"
ValidURL == call.url \in {"a", "b"}
SameURL == prior.url = call.url
Check(method, invalid, insert, kind, dest, cors, attrs) ==
  /\ route = (IF call.url = "number" THEN "-" ELSE method)
  /\ outcome = (IF dev /\ (invalid \/ ~ValidURL) THEN "warn" ELSE "ok")
  /\ node = (IF ValidURL /\ insert
              THEN [kind |-> kind, url |-> IF dest = "image" THEN "-" ELSE call.url,
                    dest |-> dest, cors |-> cors, attrs |-> attrs]
              ELSE Empty)

\* @ref LLP 0401#b1
Preconnect ==
  /\ (step = 0 =>
       /\ prior = Empty /\ node = Empty
       /\ {<<c.api, c.url, c.dest, c.cors, c.options>> : c \in Calls} = ShapeInventory)
  /\ (step < 2 => \A c \in Calls : ENABLED (Next /\ call' = c))
  /\ ~ENABLED (Next /\ ~(step < 2 /\ step' = step + 1 /\ dev' = dev
                          /\ call' \in Calls /\ prior' = node))
  /\ Domain("preconnect") =>
    Check("C", call.cors = "number",
          ~SameURL \/ prior.kind # "preconnect" \/ (ExpectedCors # "-" /\ prior.cors # ExpectedCors),
          "preconnect", "-", ExpectedCors, Blank)

\* @ref LLP 0401#b2
PrefetchDNS ==
  Domain("prefetchDNS") =>
    IF dev /\ call.options = "null"
    THEN route = "-" /\ outcome = "throw" /\ node = Empty
    ELSE Check("D", call.options # "-", ~SameURL \/ prior.kind # "dns-prefetch",
               "dns-prefetch", "-", "-", Blank)

ScriptPresent == SameURL /\ prior.kind \in {"module", "classic"}
ScriptHint == SameURL /\ ((prior.kind = "modulepreload" /\ prior.dest # "font")
                         \/ (prior.kind = "preload" /\ prior.dest = "script"))
StyleHint == SameURL /\ prior.kind = "preload" /\ prior.dest = "style"
StylePresent == SameURL /\ prior.kind = "stylesheet"
ScriptAttrs ==
  IF RichArgs THEN <<"hash", "salt", "high", "-", "-", "-", "-", "-", "-">>
  ELSE Blank
Resource(method, kind, allowed, style) ==
  LET inherit == IF style THEN StyleHint ELSE ScriptHint
      fresh == IF style THEN ~StylePresent ELSE ~ScriptPresent
      attrs == IF style THEN
                 IF RichArgs THEN <<"hash", "-", "high", "-", "-", "-", "-", "-", "theme">>
                 ELSE [Blank EXCEPT ![9] = "default"]
               ELSE ScriptAttrs
  IN Check(IF allowed THEN method ELSE "-", ~allowed, allowed /\ fresh, kind, "-",
           IF inherit /\ ~RichArgs THEN prior.cors ELSE ExpectedCors,
           IF inherit THEN [attrs EXCEPT ![5] = prior.attrs[5],
                            ![1] = IF style \/ RichArgs THEN @ ELSE prior.attrs[1]]
           ELSE attrs)

\* @ref LLP 0401#b3
Preinit ==
  Domain("preinit") =>
    IF call.dest = "style" THEN Resource("S", "stylesheet", TRUE, TRUE)
    ELSE Resource("X", "classic", call.dest = "script", FALSE)

\* @ref LLP 0401#b4
PreinitModule ==
  Domain("preinitModule") => Resource("M", "module", call.dest # "worker", FALSE)

\* @ref LLP 0401#b5
Preload ==
  Domain("preload") =>
    LET invalid == call.dest \in {"-", "number", ""}
        sizes == IF call.options = "small" THEN "8px" ELSE "12px"
        exists == CASE call.dest = "image" -> prior.dest = "image" /\ prior.attrs[8] = sizes
                    [] call.dest = "style" -> StyleHint \/ StylePresent
                    [] call.dest = "script" -> ScriptHint \/ ScriptPresent
                    [] OTHER -> SameURL /\ prior.kind = "preload" /\ prior.dest = call.dest
    IN Check(IF invalid /\ call.dest # "" THEN "-" ELSE "L", invalid,
             ~invalid /\ ~exists, "preload", call.dest, ExpectedCors,
             IF RichArgs THEN <<"hash", "salt", "high", "text/plain", "origin",
                               "print", "set", sizes, "-">> ELSE Blank)

\* @ref LLP 0401#b6
PreloadModule ==
  Domain("preloadModule") =>
    LET dest == IF call.dest \in {"worker", "font"} THEN call.dest ELSE "-"
        exists == IF dest = "font" THEN SameURL /\ prior.kind = "modulepreload" /\ prior.dest = "font"
                  ELSE ScriptHint \/ ScriptPresent
    IN Check("m", call.dest = "number", ~exists, "modulepreload", dest, ExpectedCors, ScriptAttrs)
====
