---- MODULE ClassComparison ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea: shared/shallowEqual.js,
\* shared/objectIs.js, ReactFiberClassComponent.js:245-293,1093-1105.
EXTENDS FiniteSets

\* Scalar symbols stand for Object.is identity classes. In particular,
\* structural copies are separate object tokens, NaN is one token, and
\* signed zero uses two distinct tokens. Inputs are enumerable own keys.
Shallow(a, b) ==
  /\ Cardinality(DOMAIN a) = Cardinality(DOMAIN b)
  /\ \A key \in DOMAIN a : key \in DOMAIN b /\ a[key] = b[key]

ShouldRender(force, contextChanged, policy, oldProps, nextProps, oldState, nextState) ==
  force \/ contextChanged \/
    CASE policy = "allow" -> TRUE
      [] policy = "deny" -> FALSE
      [] OTHER -> ~Shallow(oldProps, nextProps) \/ ~Shallow(oldState, nextState)
====
