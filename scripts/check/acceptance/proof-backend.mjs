import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

// A native tlapm on PATH changes the proof manager's standard library.
export function proofEnvironment(parent = process.env) {
  const z3 = execFileSync('/bin/sh', ['-c', 'command -v z3'], {env: parent, encoding: 'utf8'}).trim();
  return {PATH: '/bin', REACT_TLA_Z3: resolve(z3)};
}

// tla-ts 0.0.22 appends the output redirection to this shell command.
// Shell substitution discards NULs and trailing newlines. Compare the raw
// bytes too, allowing at most one final newline.
export const z3Command = `(
  raw="solver-$$.out"
  trap 'command -p rm -f "$raw"' EXIT
  "$REACT_TLA_Z3" -T:5 "$file" >"$raw" 2>&1 || exit 1
  answer=$(command -p cat "$raw") || exit 1
  case "$answer" in
    unsat|sat|unknown)
      printf '%s\\n' "$answer" | command -p cmp -s "$raw" - ||
        printf '%s' "$answer" | command -p cmp -s "$raw" - || exit 1
      printf '%s\\n' "$answer" ;;
    *) exit 1 ;;
  esac
)`;
