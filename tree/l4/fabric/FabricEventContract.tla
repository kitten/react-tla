---- MODULE FabricEventContract ----

NativePriority(fixed, active, category) ==
  IF fixed THEN
    CASE category \in {"discrete", "start", "end"} -> "sync"
      [] category = "continuous" -> "continuous"
      [] category = "idle" -> "idle"
      [] active -> "continuous"
      [] OTHER -> "default"
  ELSE
    CASE category \in {"end", "discrete"} -> "sync"
      [] category = "continuous" \/ active -> "default"
      [] OTHER -> "sync"

Continues(fixed, active, category, nativePayload) ==
  CASE category = "end" -> FALSE
    [] category = "start" -> active \/ fixed \/ nativePayload
    [] OTHER -> active

ResolvePriority(native, override) ==
  IF override # "none" THEN override ELSE native

====
