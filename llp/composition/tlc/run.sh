#!/bin/sh
set -eu
root=$(pwd)
archive=$root/llp/composition/tlc
: "${TLA_JAR:?set TLA_JAR to an absolute path to tla2tools.jar}"
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
cp "$archive"/*Pair.tla "$archive"/*.cfg "$scratch"
cp tree/l0/commit-phase/CommitPhaseContract.tla tree/l1/effects-refs/EffectsRefsContract.tla tree/l1/external-stores/ExternalStoresContract.tla public/contracts/ReconcilerContract.tla public/contracts/SuspenseContract.tla public/contracts/SuspenseTransitionsContract.tla "$scratch"
cd "$scratch"
run_tlc() {
  name=$1
  module=$2
  code=0
  java -XX:+UseParallelGC -cp "$TLA_JAR" tlc2.TLC -workers 1 -fp 0 -noGenerateSpecTE -config "$name.cfg" "$module.tla" > "$name.log" 2>&1 || code=$?
  echo "$name $code"
  case "$name:$code" in
    loose:12) grep -Fq 'Error: Invariant Aligned is violated.' "$name.log" ;;
    Fits:12|unready:12) grep -Fq 'Error: Invariant Fits is violated.' "$name.log" ;;
    Spec:13) grep -Fq 'Error: Temporal property Drains was violated.' "$name.log" ;;
    loose:*|Fits:*|unready:*|Spec:*) exit 1 ;;
    *:0) grep -Fq 'Model checking completed. No error has been found.' "$name.log" ;;
    *) tail "$name.log"; exit 1 ;;
  esac
  grep -E 'Error:|states generated|Model checking completed|depth of' "$name.log" || tail -10 "$name.log"
}
for name in link1 link2 link4 loose Spec FairSpec; do run_tlc "$name" CommitPair; done
for name in reveal1 reveal2 reveal4 unready; do run_tlc "$name" RevealPair; done
for name in Fits Two; do run_tlc "$name" StorePair; done
