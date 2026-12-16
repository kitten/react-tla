# Preserve setup order: jar checks validate the engine first. The tla-ts
# family reserves the output directory before selecting its checker.
flight_jar_directory() {
  . "$flight_root/scripts/model/model-engine.sh"
  engine_jar_args "$@"
  mkdir "$engine_out"
  root=$flight_root
}

flight_jar_reports() {
  flight_jar_directory "$@"
  reports=$(cd "$engine_out" && pwd)
}

flight_ts_reports() {
  test "$#" = 1
  mkdir "$1"
  reports=$(cd "$1" && pwd)
  root=$flight_root
  dir=$root/tree/l4/flight-wire
  . "$root/scripts/model/model-engine.sh"
  engine_setup tla-ts
}

flight_config() { # property prefix, label, base, spec, constant edit, checks...
  label=$2 base=$3 spec=$4 edit=$5
  sed -e "s/^SPECIFICATION .*/SPECIFICATION $spec/" -e "$edit" \
    -e '/^INVARIANT/d' -e "/^$1/d" "$base.cfg" >"$label.cfg"
  shift 5
  printf '%s\n' "$@" >>"$label.cfg"
}

flight_stage_profiles() (
  model=$1 report=$2
  shift 2
  cp "$model.tla" "$@" "$report/"
  flight_stage_configs "$model" "$report" "${model%/*}/manual-configs/${model##*/}.zero.cfg"
)

flight_stage_configs() (
  model=$1 report=$2
  cp "$model.cfg" "$report/main.cfg"
  cp "$model.alt.cfg" "$report/alt.cfg"
  cp "$3" "$report/zero.cfg"
)

flight_mutant() { # label, fault, invariant, base config
  sed -e "s/Fault = \"none\"/Fault = \"$2\"/" -e "s/^INVARIANTS .*/INVARIANT $3/" \
    -e '/^PROPERTY /d' "$4.cfg" >"$1.cfg"
  run "$1" "$1.cfg" "$3"
}

flight_print_profile() {
  rg "(${2:-^Error:.*violated}|states generated|No error has been found)" "$1.log"
}

# Set label and status. Record the exit before checking any diagnostics.
flight_record() {
  label=$1 status=0
  shift
  "$@" >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
}

flight_require() { # expected verdict, grep options and violation pattern
  expected=$1
  shift
  if test "$expected" = pass; then
    test "$status" = 0
    grep -q 'Model checking completed. No error has been found' "$label.log"
  else
    test "$status" != 0
    grep "$@" "$label.log"
  fi
}

flight_four() { # label, module, verdict, optional grep arguments
  module=$2 expected=$3
  flight_record "$1" engine_tlc 4 "" "$1.cfg" "$module.tla"
  shift 3
  if [ "$#" -eq 0 ]; then
    set -- -Eq "^Error: (Invariant|Temporal property) $expected (is|was) violated"
  fi
  flight_require "$expected" "$@"
}

flight_summary() {
  printf '%s: %s ' "${2:-}$label" "$expected"
  grep -E "$1" "$label.log" | tr '\n' ' '
  printf '\n'
}

check_flight_model() {
  if test "$#" = 4; then
    flight_four "$1" "$2" "$3" -Eq "$4"
  elif test "${flight_refines_location:-}" && test "$3" = Refines; then
    flight_four "$@" -Eq '^Error: Action property line .* of module FlightOrdinaryHints is violated'
  else
    flight_four "$@"
  fi
  flight_summary '(^Error:.*violated|distinct states found, 0|No error has been found)'
}

# These render checks use the lock-matched offline tree's checker directly.
flight_render_setup() {
  artifacts=$(CDPATH= cd -- "$1" && pwd)
  cmp "$flight_root/pnpm-lock.yaml" "$artifacts/pnpm-lock.yaml"
  engine=$artifacts/node_modules/.bin/everystate
  case $("$engine" -h 2>&1 | sed -n '1p') in
    'everystate 0.4.7 '*) ;;
    *) if [ -n "$3" ]; then echo "$3" >&2; fi; exit 2 ;;
  esac
  mkdir "$2"
  report=$(CDPATH= cd -- "$2" && pwd)
  cd "$flight_root/tree/l4/flight-wire"
}

flight_render_pass() {
  output=$report/$1 module=$2
  shift 2
  "$engine" -workers 4 "$@" -config "$output.cfg" "$module" >"$output.log" 2>&1
  rg -q 'Model checking completed. No error has been found' "$output.log"
}

flight_render_violation() {
  workdir=$1 log=$2 invariant=$3 status=0
  shift 3
  if [ -n "$workdir" ]; then
    (cd "$workdir" && "$engine" "$@") >"$log" 2>&1 || status=$?
  else
    "$engine" "$@" >"$log" 2>&1 || status=$?
  fi
  test "$status" = 12
  rg "Invariant $invariant is violated" "$log"
}
