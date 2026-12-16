# Model checker selection for the shell model checks. Source it with
#   . "$(dirname -- "$0")/model-engine.sh"
# The default engine is everystate 0.4.7 from node_modules/.bin/everystate.
# REACT_TLA_ENGINE=legacy runs the engine each script used before: tla-ts
# 0.0.10 (node_modules/tla-ts-legacy, else node_modules/tla-ts) for
# engine_setup tla-ts, and Java TLC from the jar the caller passes for
# engine_jar_args.

engine_root=${flight_root:-$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)}

case ${REACT_TLA_ENGINE:-everystate} in
  everystate) engine_kind=everystate ;;
  legacy) engine_kind=legacy ;;
  *) echo "REACT_TLA_ENGINE must be legacy or unset (everystate)" >&2; exit 2 ;;
esac

engine_everystate() {
  engine_bin=$engine_root/node_modules/.bin/everystate
  test -x "$engine_bin" || { echo "everystate not installed: $engine_bin" >&2; exit 2; }
  engine_banner=$("$engine_bin" -h 2>&1 | sed -n 1p) || true
  case $engine_banner in
    'everystate 0.4.7 '*) ;;
    *) echo "expected everystate 0.4.7, found: $engine_banner" >&2; exit 2 ;;
  esac
  engine_name=everystate
}

# engine_setup tla-ts: a script whose old engine is tla-ts 0.0.10.
engine_setup() {
  test "$1" = tla-ts
  if test "$engine_kind" = everystate; then engine_everystate; return; fi
  for engine_pkg in tla-ts-legacy tla-ts; do
    engine_pkg=$engine_root/node_modules/$engine_pkg
    test -f "$engine_pkg/package.json" && break
  done
  grep -Eq '"version": *"0\.0\.10"' "$engine_pkg/package.json" 2>/dev/null ||
    { echo "REACT_TLA_ENGINE=legacy needs tla-ts 0.0.10 at $engine_pkg" >&2; exit 2; }
  engine_cli=$engine_pkg/dist/cli.js
  engine_name=tla-ts
}

# engine_jar_args "$@": a script whose old engine is Java TLC, called as
# <jar> <dir> or, with everystate, <dir>. Sets jar (empty unless legacy)
# and engine_out. The default engine does not use a given jar.
engine_jar_args() {
  jar=
  if test "$engine_kind" = legacy; then
    test "$#" = 2 || { echo "REACT_TLA_ENGINE=legacy: usage: $0 <tla2tools.jar> <dir>" >&2; exit 2; }
    jar=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
    test -f "$jar"
    engine_name=java
    shift
  else
    case $# in
      1) ;;
      2) echo "everystate: not using $1 (REACT_TLA_ENGINE=legacy runs it)" >&2; shift ;;
      *) echo "usage: $0 [<tla2tools.jar>] <dir>" >&2; exit 2 ;;
    esac
    engine_everystate
  fi
  engine_out=$1
}

# engine_tlc WORKERS METADIR CONFIG SPEC: runs in the current directory.
# METADIR is used by Java TLC only.
engine_tlc() {
  case $engine_name in
    everystate) "$engine_bin" -workers "$1" -config "$3" "$4" ;;
    tla-ts) node "$engine_cli" -workers "$1" -config "$3" "$4" ;;
    java) java -cp "$jar" tlc2.TLC -workers "$1" -metadir "$2" -config "$3" "$4" ;;
  esac
}

engine_coverage() {
  "$engine_bin" -workers "$1" -coverage 1 -config "$2" "$3"
}

engine_log_profile() {
  engine_tlc 1 "$1.states" "$2" "$3" >"$1.log" 2>&1
}

# LOG STATUS EXPECTED PATTERN [exit|drained] [required negative status]
engine_verdict() {
  if [ "$3" = pass ]; then
    test "$2" = 0
    rg -q 'Model checking completed. No error has been found' "$1"
    if [ "${5:-}" = drained ]; then
      rg -q '0 states left on queue' "$1"
    fi
  else
    if [ -n "${6:-}" ]; then test "$2" = "$6"; else test "$2" != 0; fi
    rg -q "$4" "$1"
  fi
}

# LABEL CONFIG SPEC EXPECTED PATTERN [exit|drained] [required negative status]
# Both exit and drained retain the status even if the verdict check fails.
engine_profile() (
  status=0
  engine_log_profile "$1" "$2" "$3" || status=$?
  if [ -n "${6:-}" ]; then
    printf '%s\n' "$status" >"$1.exit"
  fi
  engine_verdict "$1.log" "$status" "$4" "$5" "${6:-}" "${7:-}"
)

# LABEL CONFIG EXPECTED SPEC. EXPECTED is pass or a violation pattern.
engine_expect_tlc() (
  engine_profile "$1" "$2" "$4" "$3" "$3"
  rg '(^Error:|states generated|No error has been found)' "$1.log"
)

# The sha256 of the checker that runs: the jar, or the native everystate
# binary that the launcher selects.
engine_sha256() {
  case $engine_name in
    java) shasum -a 256 "$jar" | cut -d ' ' -f 1 ;;
    everystate) shasum -a 256 "$engine_root/node_modules/everystate/native/$(node -p 'process.platform + "-" + process.arch')/everystate" |
      cut -d ' ' -f 1 ;;
    *) shasum -a 256 "$engine_cli" | cut -d ' ' -f 1 ;;
  esac
}
