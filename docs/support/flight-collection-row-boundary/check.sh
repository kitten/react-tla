#!/bin/sh
# Run from the lock-matched offline dependency checkout.
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
model=$here/FlightCollectionRowBoundary.tla
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
check() {
  pnpm --config.verify-deps-before-run=false --offline exec everystate \
    -workers 1 -config "$out/$1.cfg" "$model"
}
cp "$here/actual.cfg" "$out/actual.cfg"
check actual
sed 's/INVARIANT Publication/INVARIANTS Publication Identity/' "$out/actual.cfg" > "$out/identity.cfg"
status=0
check identity > "$out/identity.log" 2>&1 || status=$?
test "$status" = 12
rg '^Error: Invariant Identity is violated' "$out/identity.log"
sed 's/RegisterBare = FALSE/RegisterBare = TRUE/' "$out/identity.cfg" > "$out/registered.cfg"
check registered
