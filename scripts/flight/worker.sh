# Shared setup for the Flight runner's shell cases.
if test "${REACT_TLA_FLIGHT_DISPATCH:-}" != 1; then
  echo 'Use pnpm flight --list to select a Flight case' >&2
  exit 2
fi
flight_root=$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)
