#!/bin/sh
set -eu
cd "$(dirname "$0")/../../.."
runner() {
  pnpm --config.verify-deps-before-run=false --offline exec everystate "$@"
}

dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
spec=tree/l4/flight-wire/FlightOrdinaryDateSymbol

runner -workers auto -coverage 1 -config "$spec.cfg" "$spec.tla"
runner -workers 1 -coverage 1 -config "$spec.alt.cfg" "$spec.tla"

expect_failure() {
  code=$1
  verdict=$2
  shift 2
  rc=0
  runner "$@" >"$dir/probe.log" 2>&1 || rc=$?
  if [ "$rc" -ne "$code" ] || ! grep -Fq "$verdict" "$dir/probe.log"; then
    cat "$dir/probe.log"
    return 1
  fi
  grep -F "$verdict" "$dir/probe.log" | head -n 1
}

# Deliberately false invariants. Each must reach its named state.
for probe in NoAdversarial NoLate NoImmediateReverse; do
  cp "$spec.cfg" "$dir/probe.cfg"
  printf 'INVARIANT %s\n' "$probe" >>"$dir/probe.cfg"
  expect_failure 12 "Invariant $probe is violated" -config "$dir/probe.cfg" "$spec.tla"
done

# Use the same mutations as the workspace checker, even in a focused run.
node --input-type=module - "$dir" "$spec" >"$dir/mutants" <<'JS'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
const [dir, spec] = process.argv.slice(2);
const { default: mutants } = await import('./tree/l4/flight-wire/ordinary-date-symbol.mutants.mjs');
for (const { name, file, property, config = basename(spec) + '.cfg', find, replace } of mutants) {
  const source = readFileSync(spec + '.tla', 'utf8');
  if (source.split(find).length !== 2) throw new Error('Expected one mutation site for ' + name);
  const folder = join(dir, name);
  mkdirSync(folder);
  writeFileSync(join(folder, file), source.replace(find, () => replace));
  const cfg = readFileSync(join(dirname(spec), config), 'utf8').split('\n')
    .filter(line => !/^(INVARIANTS?|PROPERT(?:Y|IES)) /.test(line));
  const temporal = config.endsWith('.alt.cfg');
  cfg.push((temporal ? 'PROPERTY ' : 'INVARIANT ') + property, '');
  writeFileSync(join(folder, 'Probe.cfg'), cfg.join('\n'));
  console.log(name, file, property, temporal ? '13' : '12');
}
JS
while read -r name file property code; do
  if [ "$code" = 13 ]; then verdict="Temporal property $property was violated"
  else verdict="Invariant $property is violated"; fi
  expect_failure "$code" "$verdict" -config "$dir/$name/Probe.cfg" "$dir/$name/$file"
done <"$dir/mutants"

# Suppressing regular fallthrough can still satisfy observation invariants
# but must lose the adversarial coverage witness.
mutant="$dir/FlightOrdinaryDateSymbol.tla"
sed 's/Emit(a, MinOne, TRUE)/Emit(a, 0, TRUE)/' "$spec.tla" >"$mutant"
cp "$spec.cfg" "$dir/coverage.cfg"
printf 'INVARIANT NoAdversarial\n' >>"$dir/coverage.cfg"
runner -config "$dir/coverage.cfg" "$mutant"

if [ "$#" -gt 0 ]; then
  NODE_ENV=production node --conditions=react-server \
    conformance/flight/flight-ordinary-date-symbol/replay.mjs "$1" "$dir"
  for trace in "$dir/"*.jsonl; do
    runner conform -json -hidden 8 -trace "$trace" -config "$spec.cfg" "$spec.tla"
  done
fi
