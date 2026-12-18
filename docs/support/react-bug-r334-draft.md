# Compiler healthcheck omits a component with a Hook error

Local draft for owner review. Unfiled under Q23.

At bd1b10d8245dafb4aa78bd459ea546464fd0faa0 use this single Other.jsx
file as the healthcheck CLI input.

```jsx
export default function Other({x}) { if(x) React.useState(0); return <b>{x}</b>; }
```

The compiler with the same noEmit, infer and critical_errors options
reports CompileError, category Hooks, severity Error. I expected the
healthcheck to include the failed component in its denominator. In both
development and production the report says 0 out of 0. With one valid
App.jsx alongside it, the report says 1 out of 1.

The switch in react-compiler-healthcheck/src/checks/reactCompiler.ts
still tests old severity names such as InvalidReact. Error reaches the
throwing default case. The file-level catch ignores it. Updating the
mapping and testing that failed components contribute to the total
would protect against an incorrectly perfect result.

See [R-334](../../llp/0437-compiler-health.explainer.md#r-334).
