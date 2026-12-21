import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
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
  for (const file of readdirSync(cwd).filter(name => name.startsWith('solver-reason.'))) {
    const raw = readFileSync(join(cwd, file), 'utf8');
    const match = /^unknown\n\(:reason-unknown "(?:canceled|push canceled|max\. resource limit exceeded)"\)\n\(([^()]*)\)\n$/.exec(raw);
    const stats = match?.[1].split('\n ') ?? [];
    const counts = stats.filter(line => line.startsWith(':rlimit-count '));
    const count = Number(/^:rlimit-count +(\d+)$/.exec(counts[0])?.[1]);
    if (stats.some(line => !/^:[\w.-]+ +\d+(?:\.\d+)?$/.test(line)) ||
        counts.length !== 1 || !Number.isSafeInteger(count) || count < 1_000_000) {
      // The replay removes the stage on exit. Preserve enough of a rejected
      // reply to distinguish a timeout from malformed statistics afterwards.
      throw new Error('External proof solver did not confirm its resource limit in ' +
        file + ': ' + JSON.stringify(raw.slice(0, 4096)));
    }
  }
}

// tla-ts 0.0.22 appends the output redirection to this shell command.
// Shell substitution discards NULs and trailing newlines. Compare the raw
// bytes too, allowing at most one final newline.
export const z3Command = `(
  raw="solver-$$.out"
  trap 'if [ $? -ne 0 ]; then : >solver-failed; fi; command -p rm -f "$raw"' EXIT
  "$REACT_TLA_Z3" rlimit=1000000 -T:30 "$file" >"$raw" 2>&1 || exit 1
  answer=$(command -p cat "$raw") || exit 1
  case "$answer" in
    unsat|sat|unknown)
      printf '%s\\n' "$answer" | command -p cmp -s "$raw" - ||
        printf '%s' "$answer" | command -p cmp -s "$raw" - || exit 1
      if [ "$answer" = unknown ]; then
        reason=$(command -p mktemp ./solver-reason.XXXXXXXX) || exit 1
        command -p sed 's/^(exit)$/(get-info :reason-unknown) (get-info :all-statistics)/' "$file" |
          "$REACT_TLA_Z3" -in rlimit=1000000 -T:30 >"$reason" 2>&1 || exit 1
      fi
      printf '%s\\n' "$answer" ;;
    *) exit 1 ;;
  esac
)`;
