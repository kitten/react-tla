import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

// A native tlapm on PATH changes the proof manager's standard library.
export function proofEnvironment(parent = process.env) {
  const z3 = execFileSync('/bin/sh', ['-c', 'command -v z3'], {env: parent, encoding: 'utf8'}).trim();
  return {PATH: '/bin', REACT_TLA_Z3: resolve(z3)};
}

// A failed backend can leave a genuine obligation unproved even in an
// unedited module. Its diagnostic alone cannot validate a control.
export function checkBackend(cwd) {
  if (existsSync(join(cwd, 'solver-failed'))) throw new Error('External proof solver failed or returned malformed output');
}

export function unresolvedLocations(cwd) {
  const file = join(cwd, 'solver-unresolved');
  if (!existsSync(file)) return new Set();
  return new Set(readFileSync(file, 'utf8').trimEnd().split('\n').map(line => {
    const location = /^;; Generated from file (.+)$/.exec(line)?.[1];
    if (!location) throw new Error('Missing proof obligation location');
    return location;
  }));
}

// tla-ts 0.0.22 appends the output redirection to this shell command.
// Shell substitution discards NULs and trailing newlines. Compare the raw
// bytes too, allowing at most one final newline.
export const z3Command = `(
  raw="solver-$$.out"
  trap 'if [ $? -ne 0 ]; then : >solver-failed; fi; command -p rm -f "$raw" "$raw.reason"' EXIT
  location=$(command -p grep '^;; Generated from file ' "$file") || exit 1
  "$REACT_TLA_Z3" rlimit=1000000 -T:4 "$file" >"$raw" 2>&1 || exit 1
  answer=$(command -p cat "$raw") || exit 1
  case "$answer" in
    unsat|sat|unknown)
      printf '%s\\n' "$answer" | command -p cmp -s "$raw" - ||
        printf '%s' "$answer" | command -p cmp -s "$raw" - || exit 1
      if [ "$answer" = unknown ]; then
        command -p sed 's/^(exit)$/(get-info :reason-unknown)/' "$file" |
          "$REACT_TLA_Z3" -in rlimit=1000000 -T:4 >"$raw.reason" 2>&1 || exit 1
        printf '%s\\n' unknown '(:reason-unknown "max. resource limit exceeded")' |
          command -p cmp -s "$raw.reason" - ||
          printf '%s\\n' "$location" >>solver-unresolved || exit 1
      fi
      printf '%s\\n' "$answer" ;;
    *) exit 1 ;;
  esac
)`;
