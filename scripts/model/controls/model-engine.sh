# Shared shell checks use the same pinned native checker as the package.
engine_root=${flight_root:-$(CDPATH= cd -- "$(dirname -- "$0")/../../.." && pwd)}

if [ "${REACT_TLA_ENGINE:-everystate}" != everystate ]; then
  echo "REACT_TLA_ENGINE must be everystate or unset" >&2
  exit 2
fi

engine_everystate() {
  engine_bin=$engine_root/node_modules/.bin/everystate
  test -x "$engine_bin" || { echo "everystate not installed: $engine_bin" >&2; exit 2; }
  engine_banner=$("$engine_bin" -h 2>&1 | sed -n 1p) || true
  case $engine_banner in
    'everystate 0.4.13 '*) ;;
    *) echo "expected everystate 0.4.13, found: $engine_banner" >&2; exit 2 ;;
  esac
}

engine_report_directory() {
  test "$#" = 1 || { echo "usage: $0 <dir>" >&2; exit 2; }
  engine_everystate
  engine_out=$1
  mkdir "$engine_out"
}

engine_check() {
  "$engine_bin" -workers "$1" -config "$2" "$3"
}

engine_coverage() {
  "$engine_bin" -workers "$1" -coverage 1 -config "$2" "$3"
}

engine_log_profile() {
  engine_check 1 "$2" "$3" >"$1.log" 2>&1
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
engine_expect() (
  engine_profile "$1" "$2" "$4" "$3" "$3"
  rg '(^Error:|states generated|No error has been found)' "$1.log"
)

# Hash the native executable selected by the package launcher.
engine_sha256() {
  shasum -a 256 "$engine_root/node_modules/everystate/native/$(node -p 'process.platform + "-" + process.arch')/everystate" |
    cut -d ' ' -f 1
}
