# Run a staged profile and require its specific passing or negative verdict.
check_flight_model() {
  label=$1 module=$2 expected=$3 status=0
  engine_tlc 4 "" "$label.cfg" "$module.tla" >"$label.log" 2>&1 || status=$?
  printf '%s\n' "$status" >"$label.exit"
  if test "$expected" = pass; then
    test "$status" = 0
    grep -q 'Model checking completed. No error has been found' "$label.log"
  else
    test "$status" != 0
    if test "${flight_refines_location:-}" && test "$expected" = Refines; then
      grep -Eq '^Error: Action property line .* of module FlightOrdinaryHints is violated' "$label.log"
    else
      grep -Eq "^Error: (Invariant|Temporal property) $expected (is|was) violated" "$label.log"
    fi
  fi
  printf '%s: %s ' "$label" "$expected"
  grep -E '(^Error:.*violated|distinct states found, 0|No error has been found)' "$label.log" | tr '\n' ' '
  printf '\n'
}
