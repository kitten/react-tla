// tla-ts 0.0.22 appends the output redirection to this shell command.
// Forward only an exact result from a successful Z3 invocation.
export const z3Command = `(
  answer=$(z3 -T:5 "$file" 2>&1) || exit 1
  case "$answer" in
    unsat|sat|unknown) printf '%s\\n' "$answer" ;;
    *) exit 1 ;;
  esac
)`;
