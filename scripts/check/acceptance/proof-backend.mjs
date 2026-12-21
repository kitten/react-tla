import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

// A native tlapm on PATH changes the proof manager's standard library.
export function proofEnvironment(parent = process.env) {
  const z3 = execFileSync('/bin/sh', ['-c', 'command -v z3'], {env: parent, encoding: 'utf8'}).trim();
  return {PATH: '/bin', REACT_TLA_Z3: resolve(z3)};
}

// tla-ts 0.0.22 appends the output redirection to this shell command.
// Forward only an exact result from a successful Z3 invocation.
export const z3Command = `(
  answer=$("$REACT_TLA_Z3" -T:5 "$file" 2>&1) || exit 1
  case "$answer" in
    unsat|sat|unknown) printf '%s\\n' "$answer" ;;
    *) exit 1 ;;
  esac
)`;
