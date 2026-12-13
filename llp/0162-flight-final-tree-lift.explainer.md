# Final trees of successful mixed Flight roots on the pinned DOM path

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production client (Q18) and pinned React DOM production client (Q61)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open under Q67–Q69.

Q61 requires equal final rendered trees with fixed render inputs only
for renderers that do not retain delivery history
([R-088](../docs/support/rulings.md#r-088)).
[LLP 0111](0111-flight-quiescent-render.explainer.md) gives the abstract
rule (B1–B4) and one concrete witness, the R-088 primary tree (B5).
Item 5 of the plan for benign checks in the
[coverage matrix](../docs/support/flight-wire-coverage-matrix.md) asks
to lift each covered row to the final tree.

This LLP describes the proposed lift using production source at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, the historical evidence
pin. Throughout this LLP, “pinned” in the source argument refers to
that revision. The workspace [React pin](../react.sha) is
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. Transferring the source
argument to the workspace pin requires rechecking the cited paths and
their premises. The proposed lift has these input and renderer classes.

- the inputs are those of `MRF` of
  [LLP 0159](0159-flight-blob-root-fields.explainer.md) B19, and by
  B26 those of `MRL` of its B20, by B27 those of `MRU` of its B21,
  by B28 those of `MRS` of its B22, by B29 those of `MRK` of its B23,
  by B31 those of `MRI` of its B24, by B32 those of `MRG` of its
  B25, by B47 those of `MRD` of its B26, by B48 those of `MRDN`
  of its B27 and by B49 those of `MRDS` of its B28, over the
  mixed roots of [LLPs 0156](0156-flight-multiple-iterator-fields.explainer.md),
  [0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md),
  with its B12, and
  [0158](0158-flight-blob-leaves-mixed-root.explainer.md), with a fixed
  call program on their successful iterator handles;
- the renderers are positional boundary renderers: function components
  with no hook other than `use`, ordinary host elements with text only,
  and one level of keyed `Suspense` boundaries.

B1 fixes the inputs, the program and the profile. B2 fixes the
renderer class. B3 describes the chunk read by `use` and proposes checks for
registration delivery, React work outside client steps (`RJ`) and
preservation across extra registrations (`EX`). B4 describes the
proposed stability condition for settled values. B5 gives the congruence table
of the declared reads. B6 describes the proposed finite derivation. B7 gives the source
cases for a proposed commit correspondence across boundaries. B8 describes the
lift. B9 states the reusable rule. B10 lists the missing obligations.
B11 describes L1–L3 directly for the hint-free standalone roots of
LLPs 0150–0154, which are also in `D` when the premises of `M` of
LLP 0156 B10 hold, and, under host premises for the React DOM
dispatcher, for their inputs with admitted hints. B12 describes L1–L3
directly for the standalone roots of LLP 0126, which are also in `D`
with the premises of `M`, and carries them to the inputs of
LLPs 0143–0144 with admitted hints through erasure and `RJ-H`. B13
carries B12 to the standalone roots of LLPs 0145 and 0147–0149, which
have a writer row before the done row, without hints and with
admitted hints. B14 checks that the standalone roots of LLPs 0127–0128
with benign Blob leaves are in `D` under stated premises, and traces
the flag bridge, the delivery with deferred grants and `EX` that B8
uses for them. B15 checks that the successful standalone roots of
LLP 0130, with or without Blob leaves, are in `D` under stated
premises for the fixed program `ΠX` with two readers, and traces the
two factory calls, the sharing of cells and wrappers and the exclusion
of listener demand. B16 widens `Π` to a class `ΠL` with staggered
factory and `next()` calls and demand from returning listeners on any
reader, with one `render` in `f0` that captures only the calls of
`f0`, for every input of `D`. It names what is outside `ΠL`, with
the first missing obligation of each case. B17 widens `ΠL` to `ΠN`
with path-N nodes: `await` on an iterator site and one `for await`
loop over a reader that only the loop and `f0` call, under H1–H3,
`EL` and a loop premise `FA`. It names what is outside `ΠN`. B18
lifts the direct carries of B11–B13 for `SR`, `SRH`, `SU`, `SUH`,
`SW` and `SWH` from `ΠS` to `ΠL` and `ΠN`, with a proposed comparison of slice transfer and the hint path
against nodes and promise jobs, and
with P1–P7 of LLP 0155 B1 and the fixed lists of B16 in place of P8.
B19 proposes the transfer of the joint roots of LLP 0156 B1, with `k ≥ 2` single-shot
fields such as those of `SR`, `SU` and `SW`, under the premises of
that LLP and not those of `M`, with a direct program of `ΠL` or `ΠN`.
With the premises of `M` these roots are already in `D`. B20 proposes the transfer of
the class `KH` of LLP 0156 B13, with hint calls before the first
suspension of each generator, to the container under the same
programs and the host premises of B11, through a joint slice transfer
over the re-split of LLP 0156 B13 step 7. B21 proposes the transfer of the class `MH`
of LLP 0156 B14, the mixed input `M` with such hints and with no `X`
field and no Blob, to the container under `Π`, `ΠL` and `ΠN`, through
a slice transfer `ST-M` over the re-split of LLP 0156 B14 step 6, with
no claim that the input is in `D`. B22 proposes the transfer of the class `MXH` of
LLP 0156 B14, the input `MX` of LLP 0157 with such hints and with no
Blob, in the same way, through a slice transfer `ST-X` that adds the
factory calls, the read index of each reader and the shared or
fast-path cells of each `X` handle. B23 proposes the transfer of the class `MBH` of
LLP 0156 B14, the input `MB` of LLP 0158 with such hints, in the same
way, through a slice transfer `ST-B` that adds the type and part
definitions, the model at each Blob ID, the holders that wait on it
and the deferred grants. B21 states the stable receipt SIR that the
slice transfers read, and B23 adds the stable parts SIP. The hinted
carries of B11–B13, B18 and B20 take SIR for their runs with hint
rows. B24 proposes the transfer of
the classes of LLP 0156 B15 in the same way: one `X` as the only root
field with hints through `ST-X` with one field, one iterator field with
Blob leaves, with or without an ordinary part, through `ST-B` with one
field, and several Blob leaves in one return through `ST-B` with an
exact dependency count for the outline of the return. B25 proposes the transfer of the
class `MRFH` of LLP 0156 B16, the Blob root fields and fresh trees of
`MRF` of LLP 0159 B19 with such hints, in the same way, through a
slice transfer `ST-F` that adds to `ST-B` the chunks at the Blob, list
and Promise IDs of the trees, the root, list and Promise groups, the
nested parses and the release chain. B26 proposes including the hint-free inputs
of `MRL` of LLP 0159 B20, with long-text leaves in the trees, in `D`,
and proposes a container comparison for `MRLH` of LLP 0156 B17 in the same way, through `ST-F`
with the text chunks added. B27 proposes including the hint-free inputs of `MRU` of
LLP 0159 B21, with `undefined` at the own slots of the trees, in `D`,
with a proposed comparison for reads at record fields that revival deletes, and proposes a container comparison for `MRUH` of LLP 0156 B18 in the same way, through
`ST-F` with the `undefined` slots read. B28 proposes including the hint-free inputs
of `MRS` of LLP 0159 B22, with negative zero, `NaN` and the infinities
at the value positions of the trees, in `D`, with proposed comparisons for B2 item 7 text and tests against literals, and proposes a container comparison for `MRSH`
of LLP 0156 B19 in the same way, through `ST-F` with the special
numbers read. B29 proposes including the hint-free inputs of `MRK` of LLP 0159 B23,
with `NaN` and the infinities as Map keys and Set members, in `D`, with
proposed size and iteration comparisons from B5, and
proposes a container comparison for `MRKH` of LLP 0156 B20 in the same way. B30 adds the native
lookups `m.get(k)`, `m.has(k)` and `s.has(k)` to B5, with a scalar
argument: a literal, a traversal index, a `Literal` element of a
literal list, a scalar result of a declared read, or the result of a
kind test, a comparison with a literal, `String(n)`, a concatenation
or an earlier `has`, in the forms that B2 and B5 already admit. It
describes them for `D` from the ECMAScript steps under IN and A3, with a
SameValue closure of the arguments, and carries them to the virtual
lifts of B21–B29. The direct carries have no decoded Map or Set. B31
proposes including the hint-free inputs of `MRI` of LLP 0159 B24, with BigInt values
at the value positions of the trees, in `D`, with proposed BigInt checks for kind tests, `===` and `!==` with
a literal and B30 lookups and no text, conversion or arithmetic on a BigInt declared, and
proposes a container comparison for `MRIH` of LLP 0156 B21 in the same way, through `ST-F` with
the BigInt values read. B32 proposes including the hint-free inputs of `MRG` of
LLP 0159 B25, with BigInt Map keys and Set members, in `D`, with proposed checks for B5 iteration and B30 lookups, and
proposes a container comparison for `MRGH` of LLP 0156 B22 in the same way, through `ST-F` with
the keys and members read. B32 also widens the comparison row of B5:
a BigInt scalar can be compared with a literal by all eight
operators, by the value-only steps of `IsLooselyEqual` and
`IsLessThan`. B33 admits the decimal text of a BigInt from a declared
read: `String(x)`, a substitution of an untagged template and a binary
`+` with a text operand, by `ToString` and `BigInt::toString`, under
the premise SG of B2 item 3 that the globals `Array`, `String` and
`Date` are the built-ins. The proposed check concerns `D`, with Map keys and Set members
shown as text, and the proposed transfers to `MRIH` and `MRGH`. A raw BigInt
child, a conversion to a Number, arithmetic, methods and object
coercion of a BigInt stay undeclared. B34 widens the comparison rows
of B5 to two read scalars by all eight operators, numbers, strings,
booleans, `null`, `undefined` and BigInts with special numbers and
long texts included, by the value-only steps of `IsStrictlyEqual`,
`IsLooselyEqual` and `IsLessThan`. The proposed comparison concerns `D`, the direct transfers and,
for the container, the virtual transfers that use B5. Symbols and objects stay outside. B35 adds the
kind test `x instanceof Date` and the value reads `getTime`,
`valueOf`, `toISOString` and the UTC getters of a valid decoded Date
of the ordinary part, by the steps of `Date.prototype` on its time
value, under SG with the global `Date` added, a premise `DW` that
React does not change a decoded Date and a premise `DI` that the
client `toISOString` is a fixed function of the time value. Their
results are read scalars. Date identity, invalid Dates, setters and
the reads of local time stay outside. B36 adds `t.length`,
`t.byteLength` and the element read `t[i]`, with a literal or
traversal index in bounds, of a decoded typed array of the view kinds
of LLP 0097 other than `DataView`, by the steps of
`%TypedArray.prototype%` and `TypedArrayGetElement` on its kind and
bytes. It reads SG with the typed-array globals of the client decoder
added, a premise `TS` that no step changes the window, the buffer, the
own properties or the prototype of a decoded typed array after its
row, and a premise `LE` that the client has one byte order in both
runs. Their results are read scalars. B36 separates the backed views
and the copies of a run of the client from the virtual slice views of
a re-split. The buffer, the offset, identity, writes, `ArrayBuffer`
and `DataView` stay outside of B36. B37 adds `a.byteLength` of a
decoded `ArrayBuffer`, `v.byteLength` of a decoded `DataView`, and the
ten native getters of a decoded `DataView` with a Number literal
offset in bounds and a literal or omitted byte order, under SG with
the global `DataView` added, IN and `TS` for the two kinds. The getters take the
byte order as an argument, so B37 needs no `LE`. A decoded
`ArrayBuffer` is always a copy, and a decoded `DataView` is a backed
view or a copy. Their results are read scalars. The buffer, the
offset, identity, setters, `getFloat16` and operands that are not
literals stay outside of B37. B38 widens the key of `t[x]` and the
offset of a getter to a read scalar, with each operator scoped
separately: the key must be canonical and a valid index in bounds
after `ToPropertyKey`, a BigInt key included, and the offset must be
in bounds after a `ToIndex` that does not throw, with no BigInt
offset. The byte order stays a literal or omitted, and B38 adds no
premise. B39 lets the byte order of the eight getters with more than
one byte be a read scalar, which `ToBoolean` converts, with no `LE`.
It also declares the `undefined` result of an element read whose key
passes the gate of its item 2 (fixed, or any key under `NC` of B40)
and is canonical but not a valid integer index, with no prototype
read. Keys that are not canonical, symbols and objects stay
outside. B39 corrects the bounds of B38 for negative zero, large
BigInts and the text of an integer, and adds no premise. B40 separates
the numeric conversions that the language fixes, which need no
premise, from those with a choice of `RoundMVResult` or
`Number::toString`, and adds a premise `NC` that the client makes the
same choice in both runs. It corrects B2, B5, B30, B33, B34 and
B36–B39 for these conversions, and lists each comparison that reaches
`StringToNumber`. B41 adds the presence reads `k in x` and
`Object.hasOwn(x, k)` of a decoded plain record `x`, with a literal or
read scalar key, and `Object.keys(x)` of a record whose own-key order
is in `≈`, with the reads `ks.length` and `ks[i]` of that list. It
separates own presence from inherited presence, adds the global
`Object` to SG and reads `NC` for a key that the language does not
fix. B42 adds the value read `x[k]` of a decoded plain record with a
key operand of B41, only for an own key or a key that is missing on
the prototype, so it reads no inherited property. It adds the premise
`OP` that the `%Object.prototype%` of the two client realms agree at
each key that the code reaches, with no claim that the two runs share
one realm, and repairs the inherited reads of B5, B27 and B41 with
it. Inherited values of a computed key, other receivers and other key
forms stay outside. B43 adds `Object.values(x)` of a record whose
own-key order is in `≈`, with the reads `vs.length` and `vs[i]` of
that list, whose elements are the decoded values of the fields in
that order. It needs no `OP`, and `NC` only for a Number literal
index whose value the language does not fix. It folds the audit of
B42. B44 adds `Object.entries(x)` of the same records, with the reads
`es.length` and `es[i]` of that list and `p[0]` and `p[1]` of each
pair, whose keys and values are those of `Object.keys` and
`Object.values` in the same order, under the premises of B43. It folds
the audit of B43, which limits a literal index of a key or value list
to a value that the language fixes or `NC`. Other receivers and the
methods, iteration, destructuring and identity of a list or a pair
stay outside. B45 adds `Object.getOwnPropertyNames(x)` and
`Reflect.ownKeys(x)` of the same records, whose lists are the list of
`Object.keys`, because the client makes only enumerable string data
properties on a record. It adds the global `Reflect` to SG, bounds the
index of the row of B5 for a dense array to an own index, and folds
the audit of B44. Descriptors, symbols, the prototype and other
reflection stay outside. B46 admits an index of a dense array, and of
the lists of B41 and B43–B45, that is a read scalar or a literal-list
element, with the own-index check of B45 in `T`: a Number that is an
integer below the length or negative zero, a BigInt below the length,
or a string of the decimal digits of such an integer. It adds no
premise and keeps the index of a pair at `0` or `1`. It folds the
audit of B45.

The argument reuses only the assumed completed equality and delivery:
LLP 0159 B7 and B19 with the base classes, LLP 0155 B5, LLP 0157 B5,
B7 and B12, LLP 0160 B3 and B11, and LLP 0161 B5. For `EX` it also
reuses the parse forms and slot lemma of LLP 0159 B6 and B15,
LLP 0158 B6, the grant kinds of LLP 0160 B4 and LLP 0161 B7, and the
list lemmas of LLP 0160 B2 and LLP 0161 B3. It reuses the per-boundary commit
argument of LLP 0111 B5. B11–B13 also reuse the word, outcome and
erasure arguments of their families: LLP 0126 B2–B4, LLP 0143 B2 and B6,
LLP 0144 B4 and B5, LLP 0145 B2–B7, LLP 0146 B5 and B6, LLP 0147
B2–B7, LLP 0148 B2–B9, LLP 0149 B2–B8, LLP 0150 B2, LLP 0151 B1–B4,
B7 and B8, LLPs 0152–0154 B2–B4 and B7, and LLP 0155 B1–B6 and B9.
B14 also reuses LLP 0127 B1–B5, LLP 0128 B1–B5 and LLP 0158 B1, B6,
B8, B9 and B12. B15 also reuses LLP 0130 B1–B5, LLP 0157 B1, B4–B8
and B12, and LLP 0160 B11. B16 also reuses LLP 0156 B1, LLP 0157 B1,
B4, B5 and B7, LLP 0160 B2–B4, B6 and B7, and LLP 0161 B4 and B5. B17
also reuses LLP 0110 B4, LLP 0141 B7 and B9, LLP 0155 B4, B5 and B7
and LLP 0160 B5. B18 also reuses LLP 0143 B1 and B6, LLP 0155 B1 and
B4–B7 and LLP 0160 B5–B7. B19 also reuses LLP 0126 B1 and B4 and LLP 0156 B1–B7
and B9. B20 also reuses LLP 0156 B13, LLP 0143 B1 and B6 and
LLP 0144 B6. B21 also reuses LLP 0156 B10, B12 and B14, LLP 0133,
LLP 0134 B5 and B8, LLP 0159 B6 and LLP 0161 B1–B7 and B11. B22
also reuses LLP 0157 B1–B6 and B8, LLP 0130 B4 and B5 and LLP 0160 B1
item 3. B23 also reuses LLP 0158 B1–B9, LLP 0127 B3–B5, LLP 0128
B3–B5 and LLP 0160 B1 item 4 and B4. B24 also reuses LLP 0156 B15,
LLP 0157 B12, LLP 0158 B12–B14 and LLP 0160 B11. B25 also reuses
LLP 0156 B16 and LLP 0159 B5, B6, B9, B12–B17 and B19. B26 also
reuses LLP 0156 B17, LLP 0159 B20 and LLP 0161 B13. B27 also reuses
LLP 0156 B18, LLP 0159 B21 and LLP 0161 B14. B28 also reuses
LLP 0156 B19, LLP 0159 B22 and LLP 0161 B15. B29 also reuses
LLP 0156 B20, LLP 0159 B23 and LLP 0161 B16. B30 also reuses
LLP 0117 B2 and its Boundary contract, LLP 0159 B13, B19, B21 and B23,
LLP 0160 B1, LLP 0161 B1 and KH3 of LLP 0156 B13. B31 also reuses
LLP 0156 B21, LLP 0159 B24 and LLP 0161 B17. B32 also reuses
LLP 0156 B22, LLP 0159 B25 and LLP 0161 B18. B33 also reuses
LLP 0126 B3 and LLP 0159 B24 and B25. B34 also reuses LLP 0107,
LLP 0126 B3, LLP 0133, KH3 of LLP 0156 B13 and LLP 0159 B20–B25. B35
also reuses LLP 0126 B1 and B3, LLP 0133 B1 and B4, LLP 0134,
LLP 0145, LLP 0147, LLP 0156 B1, B10, B12 and B13, LLP 0157 B1 and
LLP 0158 B1. B36 also reuses LLP 0097 B1 and its Model, LLP 0107,
LLP 0117, LLP 0126 B1–B3, LLP 0134 B8, LLPs 0143–0145 and 0147–0154,
LLP 0156 B1 and B13, LLP 0157 B1 and LLP 0159 B19. B37–B39 also reuse
the same LLPs as B36. B41 also reuses LLP 0107, LLP 0157 B7,
LLP 0159 B12, B19 and B21, and LLP 0161 B1 and B14. B42–B46 reuse
the same LLPs as B41. B16–B46 do not use the pairing of LLP 0160 B9
for their later callbacks. This LLP does not assume that the final
tree is a function of the decoded observation. The component rules of B2 explain the proposed correspondence.
Its general scope remains open.

This is a source explanation. It adds no model, probe, build or
ruling. It gives no Q60 cutoff, no Q62 qualified pass and no new gate
grade.

## Behaviour

### B1: Fix the inputs, the program and the profile

Prose-only. **Inputs.** Let `D` be the inputs of `MRF` of LLP 0159 B19
whose base input (LLP 0159 B1) is one of these:

- `M` of LLP 0156 B10 with `k ≥ 1`;
- `MX` of LLP 0157 B1;
- `MX1` of LLP 0157 B12;
- `MB` of LLP 0158 B1, `MB1` of its B12 or `MB1+` of its B14, with the
  widening of its B13.

**`MX1` in `D`.** The proposed transfer uses these prerequisites for
`MX1`, as B3–B8 do for the other bases:

1. **Base of LLP 0159.** LLP 0159 B1 names `MX1` as a base input. The
   transfer would use its B7 and B19 observation for the corresponding
   `MRF` input.
2. **Chunk delivery.** LLP 0161 B1 takes inputs of `MRF` of
   LLP 0159 B19, with their base inputs. This identifies the model
   chunks over `MX1` to which the proposed transfer applies.
3. **Site delivery.** LLP 0160 B1 item 3 names the one handle of
   `MX1`. LLP 0160 B11 supplies the proposed B2–B7 and B9 obligations
   for that handle, with eager and late grants as the cases to check.
4. **Family lemmas.** The proposed transfer requires the LLP 0157 B12
   extension of B2–B8 to `MX1`, including the site law, outcome law
   and identity relations read by B3 and B5. The cross-handle
   comparison of LLP 0156 B6 has no pair to compare with one handle.

An `MB1` whose `X` field has no Blob leaf is `MX1` (LLP 0158 B12
item 4), so it is in `D` by the same steps. The other inputs with no
Blob leaf are in `D` through their own bases: a single-shot `MB1` is
`M` with `k = 1`, `MB` is `MX` with `k ≥ 2` or `M`, and `MB1+` is `M`
with `k = 1` or `MX` (LLP 0158 B12 item 4 and B14). In this LLP a
citation of LLP 0160 B2–B7 or B9 for a site of `MX1` is through
LLP 0160 B11.

**Proposed inclusion of `MRL` in `D`.** B26 Part 1 considers the same prerequisites for the
inputs of `MRL` of LLP 0159 B20 over these bases, with LLP 0161 B13
for chunk delivery. The proposed transfer would include these inputs in `D`, and their text
chunks are outside the domain of LLP 0161.

**Proposed inclusion of `MRU` in `D`.** B27 Part 1 considers the same prerequisites for the
inputs of `MRU` of LLP 0159 B21 over these bases, with LLP 0161 B14
for chunk delivery. The proposed transfer would include these inputs in `D`. Their
`undefined` slots add no chunk, and the declared reads at a deleted
record field are those of B27.

**Proposed inclusion of `MRS` in `D`.** B28 Part 1 considers the same prerequisites for the
inputs of `MRS` of LLP 0159 B22 over these bases, with LLP 0161 B15
for chunk delivery. The proposed transfer would include these inputs in `D`. Their special
numbers add no chunk, and the declared reads of a special number are
those of B28.

**Proposed inclusion of `MRK` in `D`.** B29 Part 1 considers the same prerequisites for the
inputs of `MRK` of LLP 0159 B23 over these bases, with LLP 0161 B16
for chunk delivery. The proposed transfer would include these inputs in `D`. Their
special-number keys and members add no chunk, and the declared reads
of a collection with such keys and members are those of B29.

**Proposed inclusion of `MRI` in `D`.** B31 Part 1 considers the same prerequisites for the
inputs of `MRI` of LLP 0159 B24 over these bases, with LLP 0161 B17
for chunk delivery. The proposed transfer would include these inputs in `D`. Their BigInt
values add no chunk, and the declared reads of a BigInt are those of
B31, with the comparisons of B32 Part 3 and B34 and the text of
B33.

**Proposed inclusion of `MRG` in `D`.** B32 Part 1 considers the same prerequisites for the
inputs of `MRG` of LLP 0159 B25 over these bases, with LLP 0161 B18
for chunk delivery. The proposed transfer would include these inputs in `D`. Their BigInt
keys and members add no chunk, and the declared reads of a collection
with such keys and members are those of B32, with the comparisons
of B34 and the text of B33.

**Proposed inclusion of `MRD` in `D`.** B47 examines the
premises of LLP 0159 B26
over the same bases, with LLP 0161 B19 for chunk delivery. Its Date
values add no chunk. B35 gives the reads along its admitted paths.

**Proposed inclusion of `MRDN` in `D`.** B48 examines the
premises of LLP 0159 B27
over the same bases, under its host premise DN, with LLP 0161 B20 for
chunk delivery. Its invalid Dates add no chunk. B48 gives the reads
that apply.

**Proposed inclusion of `MRDS` in `D`.** B49 examines the
premises of LLP 0159 B28
over the same bases, with LLP 0161 B21 for chunk delivery. Its shared
Dates add no chunk. B49 gives the reads at each slot.

Every model chunk of an input of `D` is in the domain of LLP 0161 B1.
The handles of the base input keep their controllers, rows and
outcomes: no new work of LLP 0159 reads or writes a controller or a
value of a handle (LLP 0159 B4), the handles have the outcomes of the
base class (LLP 0159 B7), and a late root grant only removes schedules
(LLP 0159 B6). So each iterator site of an input of `D` is a site of
LLP 0160 B1 items 2–4, with LLP 0160 B11 for `MX1`. This is the one
composition step that this LLP adds between LLPs 0159 and 0160.

**Profile.** The historical production webpack Node Flight client and
production React DOM client at the revision named in Intent and
status, with the ledger flag on and no authored ledger use. LLPs
0160 and 0161 give production arguments for that revision. The
development build and the refreshed workspace pin need their own
source correspondence.

**Family premises.** The producer, transport, service and delivery
premises of the base class, of LLP 0159 B8 and B19, P1–P5 of
LLP 0155 B1 for each handle with P2 replaced by the reader structure
of LLP 0157 B4 for an `X` handle, NS, SV, IN and H1–H3 of
LLP 0160 B1, and A1–A7 of LLP 0161 B1. B3 widens A3 of
LLP 0161 B1, IN of LLP 0160 B1 and P3 of LLP 0155 B1 to the reads of
the renderer, and to nothing else.

**Program `Π`.** It is fixed before the schedule and has these parts:

1. One path-D registration `then(f0)` on chunk 0, made after
   `createFromNodeStream` returns.
2. `f0` gets the decoded root `v` (LLP 0161 B5). In `f0` the program
   makes, in a fixed order, the factory calls of each `X` field and
   the no-argument `next()` calls of each reader, with the counts of
   LLP 0156 B1 item 4 and LLP 0157 B1 item 5. It stores the chunk
   that each call returns in a fresh array `C` at the position
   (field, reader, ordinal). Then it calls `render(e)` once on the
   React root of `RS` item 1, where `e` is an element of the top
   component `A` of B2 with the props `v` and `C`.
3. Nothing else. The program makes no other registration on a chunk,
   reads no field of a chunk, and writes no decoded value, iterator,
   chunk or entry of `C` after `f0` returns. Its functions return
   normally.

`f0` runs at the root grant. That grant is in a `then` call of the
program, or in a client step at a step boundary of every controller:
LLP 0159 B6 puts the completion of the root in its parse, in the fill
of row 0, in the program call at a lazy parse, or in the dispatch of
the final base or Blob writer, and LLP 0161 B7 gives the grant kinds.
The counts of `Π` do not depend on outcomes, settlement order, timing
or identity, as LLP 0155 B1 P8 and LLP 0157 B1 item 5 require.

**Render service `RS`.** These are premises about React, not proved
here:

1. **Root.** One `createRoot` on an empty container of a DOM document,
   with default options and no hydration, called before the
   registration of `Π` item 1. Only this root writes the
   container. The program calls `render` once, in `f0`, and calls no
   other React API, in particular no `unmount`, `flushSync`,
   `startTransition` or `act`, before the sample.
2. **Service.** Every React task that is scheduled runs. Each React
   render, commit and listener that runs in a job returns normally.
   Each boundary that
   shows a fallback later gets a successful primary render, and the
   mutations of each commit complete without error (LLP 0111 B5
   item 1).
3. **Sample.** The container is sampled before unmount, after the last
   required commit, as in LLP 0111 B4.
4. **No writes to a chunk (`RW`).** Outside the lines that B3 reads,
   the reconciler writes no field of a chunk. B3 gives the evidence
   for this premise. It is not a complete inventory of the
   reconciler.

### B2: The positional boundary renderer

Prose-only. The class `PB` contains the component code of `A` and of
its descendants that satisfies items 1–8.

1. **Element kinds.** Host elements have a tag from this set: `main`,
   `section`, `div`, `p`, `ul`, `ol`, `li`, `h1`, `h2`, `h3`, `span`,
   `i` and `b`. None of these tags is a singleton or a hoistable type
   (`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:4938@f732f2ad70f3`,
   `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:6341@f732f2ad70f3`).
   None has a special branch of `setInitialProperties`: `div`, `span`,
   `p` and `li` take the fast branch, and the others the default branch
   (`Source packages/react-dom-bindings/src/client/ReactDOMComponent.js:1095@f732f2ad70f3`).
   The other element kinds are `Suspense`, arrays of elements and
   function components. There are no `Fragment` elements, keyed or
   not, no class components, portals, `lazy`, `memo`, `forwardRef`,
   context providers, `Activity`, `SuspenseList` or `ViewTransition`.
   Each function component returns one element of these kinds or an
   array of them. It never returns `null`, `undefined`, a boolean, a
   string or a number.
2. **Props.** A host element gets only `key` and `children`. Its
   children are one string, a list of elements, or absent. There is no
   attribute, `style`, event handler, `ref` or
   `dangerouslySetInnerHTML`. A `Suspense` gets only `key`, `fallback`
   and `children`.
3. **Hooks, effects and globals.** No hook other than `use`. So there
   is no state, reducer, effect of any kind, ref, context, memo,
   callback, ID, transition, deferred value, optimistic state, action
   state or external store. A component reads only these global
   bindings: `Map`, `Set` and `Blob` as the right operand of the
   `instanceof` kind tests of B5, which A3 of LLP 0161 B1 keeps
   unmodified, `Array` in the kind test `Array.isArray(x)` of B5,
   `String` in `String(n)` of item 7, `String(x)` of B33 and
   `String(i)` of B30 item 2, `Date` in the kind test
   `x instanceof Date` of B35, `Object` in `Object.hasOwn(x, k)`
   and `Object.keys(x)` of B41, `Object.values(x)` of B43,
   `Object.entries(x)` of B44 and `Object.getOwnPropertyNames(x)` of
   B45, and `Reflect` in `Reflect.ownKeys(x)` of B45. It reads no
   other global binding, such as `NaN`, `Infinity`, `undefined` or
   `globalThis`, and no time, random source or other ambient value. No
   component writes a value that it can reach from its props.

   **SG.** The global bindings `Array`, `String`, `Date`, `Object` and
   `Reflect` are data properties of the global object with
   `[[Writable]]` true (clause 18 for the properties of clause 19), so
   the language does not fix them. IN and A3, as they are stated, keep
   the intrinsics and the globals `Map`, `Set` and `Blob` unmodified,
   and do not name these five bindings. This LLP reads them as the
   unmodified built-in `Array`, `String`, `Date`, `Object` and
   `Reflect` of the client realm (**SG**). SG fixes the bindings only.
   The property `isArray` of the intrinsic `Array` is the built-in
   function by IN, which keeps the intrinsics unmodified, and so are
   the methods of `%Date.prototype%` that B35 reads. `String` is the
   function of B33 fact 3. The properties `hasOwn`, `keys`, `values`,
   `entries` and `getOwnPropertyNames` of the intrinsic `Object` are
   the built-in functions by IN, as B41 and B43–B45 read them, and so
   is the property `ownKeys` of the intrinsic `%Reflect%` (B45). SG is
   a premise of B8 and of each lift of this LLP for code that reads
   one of these bindings, and B35 reads it also for the `Date` of the
   client decoder. For code that makes a typed-array read, B36 reads
   SG also for the global bindings of the eleven typed-array
   constructors that the client decoder reads, and B37 for its
   `DataView`. B38 and B39 read no binding, B41, B43 and B44 read only
   `Object`, and B45 reads `Object` or `Reflect`. A component with no
   `Array.isArray`, no `String` call, no `instanceof Date` and no call
   of `Object.hasOwn`, `Object.keys`, `Object.values`,
   `Object.entries`, `Object.getOwnPropertyNames` or `Reflect.ownKeys`
   reads none of these bindings and needs no SG.
4. **Boundaries.** Each `use` call is in a **boundary component** `Q`:
   a function component that is the only child of a `Suspense`
   element `S`. The key of `S` is a literal or a traversal index, and
   it is distinct among the siblings of `S`. The `fallback` of `S` is
   a fixed host subtree with literal text and no decoded read. The
   subtree that `Q` renders has no `Suspense` and no boundary
   component. The **static part**, all code outside boundary
   components, makes no `use` call.
5. **Use operands.** Each operand of `use` is an **admitted chunk**:
   a chunk that a `$@` names (an exposed chunk of LLP 0161 B2), or a
   chunk in `C` (an iterator site of LLP 0160 B1). `Q` has a
   fixed finite list of `use` positions. The operand of each position
   is reached from the props of `Q`, or from the result of an earlier
   position of `Q`, by declared reads (B5). Congruent tests (B5)
   decide which positions run.
6. **Traversals and keys.** A traversal goes over a dense array by
   index from `0` to `length - 1`, over a decoded typed array in the
   same way (B36), over the entries of a Map or the members of a Set in
   iteration order, over `C` by index, over a key list of B41 or B45,
   a value list of B43 or an entry list of B44 by index in the same
   way, or over a literal list. The key of each element that it
   produces is the index as a string or a literal.
7. **Text.** A string child is text of this item. Text is a literal, a
   string from a declared read, `String(n)` of a number from a declared
   read, `String(x)` of a BigInt from a declared read (B33), or a
   concatenation. `String(n)` and `String(x)` read the global `String`
   under SG (item 3). `String(n)` gives the same string in both runs
   when the language fixes the text of `n`, and otherwise under `NC`
   (B40). A concatenation is a binary `+` or an untagged
   template literal. Each operand of the `+` and each substitution of
   the template is text of this item or a BigInt from a declared read
   (B33), and at least one operand of the `+` is text of this item. A
   tagged template calls its tag function with the parts, so it is not
   text of this item. The `+` applies `ToPrimitive` and then
   `ToString` to each operand. The template applies only `ToString` to
   the value of each substitution, with no `ToPrimitive`. Both return
   a string unchanged and give the decimal text of a BigInt (B33), and
   the result is the string-concatenation of the parts in order
   (B30 fact 7). So an untagged template gives the same string as a
   chain of `+` over its head, substitutions and spans, in which the
   left operand of each `+` is a string. It adds a form of text but no
   value. No other value is an operand or a substitution, so a
   concatenation converts no number, boolean, `null` or `undefined`,
   and no BigInt other than one from a declared read.
8. **Totality (`T`).** No declared read and no component throws on the
   decoded values of the input. The proposed B5 correspondence would let `T` be checked using
   the fixed input and code across schedules. For a read `a[i]` of a dense array, `T` includes
   that its index is an own index of `a` below `a.length`, as the row
   of B5 states (B45 correction 1). For a read of B46, `T` includes
   that the key of its index operand is the decimal digits of a
   nonnegative integer below the length of its receiver, as B46 states
   for each kind of operand. For a lookup of B30, `T` includes the
   kinds of its receiver and argument (B30 item 3), for a
   comparison of B34 the scalar kind of each operand, for a Date read
   of B35 that its receiver is a decoded Date, for a typed-array read
   of B36 that its receiver is a decoded typed array of the kinds of
   B36 and that an element index is less than its length, for a read
   of B37 the kind of its receiver and that the offset plus the width
   of a getter is at most the byte length, for a read of B38 that its
   key is a valid index or its offset is in bounds after `ToIndex`, as
   B38 states for each operator, for a read of B39 that its offset is
   in bounds or its key passes the gate of B39 item 2, is canonical and
   misses, as B39 states, and for a read of B41 the kind of its
   receiver and key operand and that an index of a key list is a
   nonnegative integer below its length, as B41 and B45 state, and for
   a read of B42 the kind of its receiver and key operand and that its
   key is own or missing, as B42 states, and for a read of B43 that
   its receiver is an ordered record and that an index of a value list
   is a nonnegative integer below its length, as B43 states, and for a
   read of B44 that its receiver is an ordered record and that an
   index of an entry list is a nonnegative integer below its length,
   as B44 states, and for a read of B45 that its receiver is an
   ordered record, as B45 states. Where `T` depends on a
   numeric conversion that the language does not fix, it reads `NC`
   (B40). A string that `String` or
   a concatenation of item 7 makes, the string of `toISOString` of
   B35, a BigInt that `StringToBigInt` makes in a comparison, a
   BigInt element of B36, a BigInt result of B37 and the string of a
   key of B38, B39, B41, B42 or B46, a key list of B41 or B45, a value
   list of B43, and an entry list and its pairs of B44, are values
   that the host must allocate. The language bounds a string at
   `2^53 - 1` code units. The allocation premise of LLP 0126 B3 covers
   these values, as LLP 0159 B24 item 5 reads it for the values of the
   input (B33–B46). So `T` does not check their size, and a host that
   cannot make one of them is outside the class.

### B3: React reads a chunk and registers on it

Prose-only. **Claim.** In the production build, `use(c)` on an
admitted chunk `c` acts on `c` only in the ways of items 1–3. Items
2–4 are the registrations on `c` that this LLP traces. The traced registrations explain the proposed extension of consequence 2 to other React path-D registrations on `c`; the general delivery correspondence remains open.

1. `trackUsedThenable` reads `c.status`. On `'fulfilled'` it returns
   `c.value`
   (`Source packages/react-reconciler/src/ReactFiberThenable.js:122@f732f2ad70f3`,
   `Source packages/react-reconciler/src/ReactFiberThenable.js:217@f732f2ad70f3`).
2. Otherwise the status is a string, because every chunk status of the
   client is a string constant
   (`Source packages/react-client/src/ReactFlightClient.js:178@f732f2ad70f3`).
   So `trackUsedThenable` calls `c.then(noop, noop)` and writes
   nothing to `c`
   (`Source packages/react-reconciler/src/ReactFiberThenable.js:251@f732f2ad70f3`).
   Then it reads `c.status` again and returns `c.value` on
   `'fulfilled'`
   (`Source packages/react-reconciler/src/ReactFiberThenable.js:302@f732f2ad70f3`).
   Otherwise it suspends with `c`.
3. If the thenable tracked at the position is another object, it calls
   `then(noop, noop)` on `c` and uses the tracked one (line 171 of the
   same file).
4. The work loop reads `status` and can register
   `then(onResolution, onResolution)`
   (`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2824@f732f2ad70f3`).
   The ping and retry listeners
   (`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4916@f732f2ad70f3`,
   `Source packages/react-reconciler/src/ReactFiberCommitWork.js:1909@f732f2ad70f3`)
   attach through `attachContextPreservingListener`. With a native
   `Promise` and outside `act`, it registers `then(settle, settle)` on
   `c`. `settle` resolves a native promise without forwarding the chunk
   value, so that promise does not assimilate the value as a thenable.
   The listener runs in a later job
   (`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4969@f732f2ad70f3`).

**Evidence for `RW`.** The writes to a thenable in `trackUsedThenable`
are in the branch for a status that is not a string (lines 281–294 of
`ReactFiberThenable.js`) and in a development block (line 199).
Neither runs for a chunk in production. A text search of the non-test sources of
`packages/react-reconciler/src` at the pin for assignments to a
`status`, `value`, `reason` or `_debugInfo` property finds these
others, and none of them writes a chunk:

- the thenables that React makes for async actions
  (`Source packages/react-reconciler/src/ReactFiberAsyncAction.js:126@f732f2ad70f3`
  and 164–174 of that file);
- the nodes of the `useActionState` queue
  (`Source packages/react-reconciler/src/ReactFiberHooks.js:2306@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberHooks.js:2342@f732f2ad70f3`);
- the instance of `useSyncExternalStore`
  (`Source packages/react-reconciler/src/ReactFiberHooks.js:1856@f732f2ad70f3`);
- the `_debugInfo` field of fibers, in `ReactFiber.js`,
  `ReactChildFiber.js` and `ReactFiberBeginWork.js`.

The class has no actions and no hook other than `use` (B2 item 3), and
a fiber is not a chunk.

The search covers only `packages/react-reconciler/src`. Outside it,
`lazy` writes the `status` and `value` of a thenable
(`Source packages/react/src/ReactLazy.js:127@f732f2ad70f3`), and the
`Children` API writes `status`, `value` and `reason` of a thenable
child (`Source packages/react/src/ReactChildren.js:119@f732f2ad70f3`
and lines 120–132). `lazy` is outside the class (B2 item 1). The
`Children` API is not a declared read or rule of B5 and B6, so code of
the class does not call it. The search does not cover React DOM, the
Scheduler or the other packages. A text search also does not see a
write through a computed key, a spread or a helper. So `RW` stays a
premise.

**Consequences.**

1. **Reads are stutters.** `status`, `value` and `reason` are own data
   properties that the constructor sets
   (`Source packages/react-client/src/ReactFlightClient.js:309@f732f2ad70f3`).
   `then` is a data property of the chunk prototype
   (`Source packages/react-client/src/ReactFlightClient.js:404@f732f2ad70f3`),
   and the rest of the chain is the unmodified `Promise.prototype` and
   `Object.prototype` of IN and A3. So a read of a property of a chunk
   runs no code. It changes no field of a chunk, a controller or the
   response. The proposed transfer uses this case to preserve effects of the
   steps of LLPs 0155, 0160 and 0161 when those reads are inserted.
   This is the only widening of A3, IN and P3. `RW` is the premise
   that React writes no field.
2. **Delivery.** Each React registration of items 2–4 is a path-D
   registration with a resolve function: `noop`, `onResolution` or
   `settle`. The proposed delivery obligation requires exactly one
   call and no rejection. It uses the result object for an iterator
   site (LLP 0160 B3) and the chunk value for a `$@` chunk
   (LLP 0161 B5). The normally returning callbacks explain how the
   dispatcher can reach later entries without changing Flight state
   (`RJ` below). A `then` on a recipe parses it inside the call
   (L1 of LLP 0160 B2, M1 of LLP 0161 B3), also inside a React render.
3. **The Flight half of render service.** LLP 0111 B5 item 1 takes as
   a premise that resolution can reach React's ping and retry
   listeners. For an admitted chunk, item 2 describes it. That React then
   renders and commits stays `RS` item 2.
4. **No pairing of React registrations.** The number of React
   registrations depends on the number of render attempts, so it
   depends on the schedule. LLP 0160 B9 and LLP 0161 B10 pair the
   registrations of a fixed program, so they do not apply to them.
   This LLP uses only the claims per registration, and the outcome of
   each site and chunk. `EX` below describes the proposed independence from React registrations.

**`RJ`: no React work inside a Flight client step.** A **client step**
is a row dispatch with the fills, `close` calls and wakes inside it, or
the parse and grants inside one `then` call. A **job** is a microtask,
a promise job, or a callback of `setImmediate`, `MessageChannel` or a
timer. **Host premise `EL`:** a job starts only when no other code of
the realm runs. This is ECMAScript job semantics and the Node event
loop. LLP 0160 B5 uses the same fact for promise jobs.

**Proposed `RJ` condition.** Under `RS` item 1, the check would allow
only `noop`, `settle`, `onResolution` and the root grant’s call to
`render` inside a client step. It would require normal returns and
put React renders, commits, chunk reads and registrations in jobs
after `f0` returns. A client step can still invoke the program at a
grant. Calls allowed by that program must respect the controller
boundaries in P4 and the applicable family rule.

*Explanation.* `noop` is the empty function
(`Source packages/shared/noop.js:10@f732f2ad70f3`). `settle` calls the
resolve function of a native promise, and the reaction that calls the
listener is a later job (line 4969 of `ReactFiberWorkLoop.js`).
`onResolution` writes a variable of the work loop and calls
`ensureRootIsScheduled`
(`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2809@f732f2ad70f3`).
`render` calls `updateContainer`
(`Source packages/react-dom/src/client/ReactDOMRoot.js:107@f732f2ad70f3`),
which makes an update, puts it on the root fiber and calls
`scheduleUpdateOnFiber`
(`Source packages/react-reconciler/src/ReactFiberReconciler.js:347@f732f2ad70f3`).
That marks the lanes of the root and calls `ensureRootIsScheduled`
(`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:957@f732f2ad70f3`).
`ensureRootIsScheduled` adds the root to the schedule and, outside
`act`, schedules at most one microtask at a time
(`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:114@f732f2ad70f3`,
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:620@f732f2ad70f3`)
with `queueMicrotask`
(`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:866@f732f2ad70f3`).
That microtask processes the schedule
(`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:229@f732f2ad70f3`).
It renders a sync lane in the microtask, or it schedules
`performWorkOnRootViaSchedulerTask` with the Scheduler
(`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:470@f732f2ad70f3`),
which runs it from `setImmediate`, a `MessageChannel` message or a
timer
(`Source packages/scheduler/src/forks/Scheduler.js:531@f732f2ad70f3`).

**What runs in a client step.** A client step runs client code and
the functions that the client calls. With the unmodified intrinsics
of IN and A3, those are the functions in the lists of a chunk, and
every such entry is a function passed to `then` or a reference (L2 of
LLP 0160 B2, LLP 0161 B1). The program passes only `f0`, and React
passes only `noop`, `onResolution` and `settle` (items 2–4). So React
code runs in a client step only when one of these four functions
reaches it. `noop` reaches none. `settle` reaches only the resolve
function of a native promise. `onResolution` and `render` reach only
the lines above, which end in `ensureRootIsScheduled`. It adds the
root and schedules a microtask, or, in its fallbacks, a Scheduler task
(line 620 of `ReactFiberRootScheduler.js`). It renders nothing. So no
other entry point of React runs in a client step.

The list of other entry points is a search result, not a complete
inventory. The claim does not depend on it. The search finds these
callers of a render or of a sync flush: `flushSync`
(`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1863@f732f2ad70f3`),
`act`, `flushRoot`
(`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1800@f732f2ad70f3`),
the exported `flushSyncWork`
(`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1894@f732f2ad70f3`),
which the event batching of React DOM calls
(`Source packages/react-dom-bindings/src/events/ReactDOMUpdateBatching.js:41@f732f2ad70f3`),
the `flushSyncWork` of the React DOM dispatcher
(`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5212@f732f2ad70f3`),
and the flushes inside a commit or a passive effect pass. The program
calls neither `flushSync` nor `act` (`RS` item 1). `flushRoot` is
called only by `attemptSynchronousHydration`, for a root that is
dehydrated, and the root of `RS` item 1 has no hydration. The class
has no event handler (B2 item 2), so no event batching runs. Hints are
outside the class (LLP 0156 B1 item 3, B10 below), so the client calls
no React DOM dispatcher. The other flushes run inside a render job.
By `EL` no job starts inside a client step, which is synchronous code.
`f0` calls `render` last, and `f0` is on the stack until it returns,
which explains the proposed separation of React jobs from execution of `f0`.

The proposed React transfer uses the absence of byte delivery or end calls from React to discharge the A6 and P4 obligations. Each `then` by React
is made in a job, at a step boundary of every controller. It is a call
in a job of LLP 0161 B7 item 4, and on an iterator cell a call of the
late or eager kind of LLP 0160 B4. React makes no `next()` call and no
factory call, so the site law of LLP 0157 B4 sees only the calls of
`Π`. `RS` item 2 is still the
premise that the React jobs run and return.

**`EX`: extra React registrations.** The open extension compares a run
of an input of `D` under `Π` with extra React registrations against
the family observations for `Π` alone. It compares these parts:

1. the call program of `Π`;
2. the outcome of each call, by the outcome law of its site
   (LLP 0155 B5, LLP 0157 B5): an item, the return, or done with
   `undefined`;
3. the decoded value at each authored position, from the step at
   which the chunk that holds it is settled;
4. the delivery of each registration of `Π`.

The proposed result is preservation of the B5 observation `≈` across
the number, placement and order of React registrations.

The claim compares specified outcomes and decoded values. It does not
compare a chunk of this run with the same chunk in a run of `Π` alone.
In a run of `Π` alone a cell with a late write that no `then` reaches
stays a recipe, with no result object (LLP 0160 B4), so that run can
have no settled value at the chunk. The family arguments motivate comparing outcomes by call ordinal and
decoded values by input position in both parse cases: a write with a
listener and a later first `then` (LLP 0155 B5, LLP 0160 B4).

*Explanation.* **The call program.** By `RJ` no React step that acts on a
chunk runs before `f0` returns. `Π` makes all its calls in `f0`, and
none after `f0` returns (B1). The proposed comparison would match the prefix through the return of
`f0` to a prefix of `Π` alone with the same calls, arguments and order. Each call
returns the chunk of its site by the site law at the call: LLP 0155 B7
for a single-shot reader, LLP 0157 B4 for an `X` reader, and LLP 0156
B6 across handles. React makes no call (`RJ`), so no later step
changes a cursor or a reservation.

**The effect of one React `then`.** By L1 of LLP 0160 B2 and M1 of
LLP 0161 B3, a `then(f, g)` with React functions does at most three
things:

1. It calls `f(c.value)` on an `INITIALIZED` chunk. `f` acts on no
   Flight state (`RJ`), so the call is a stutter.
2. It appends `f` and `g` to the live arrays of a `PENDING` or
   `BLOCKED` chunk. The dispatch calls `f` once (consequence 2), which
   is a stutter, and drops `g` (L6 of LLP 0160 B2, M5 of LLP 0161 B3).
   Each React entry returns, so it does not stop the loop before a
   later entry. `Π` registers only on chunk 0, which React never holds
   (B2 item 5), so no program function shares an array with a React
   entry. A reference on the array of a `$@` chunk is fulfilled as
   before (LLP 0161 B6). The only other effect of the entry is that a
   later fill of the chunk has a resolve list, so the fill parses at
   once (M3 of LLP 0161 B3, L4 of LLP 0160 B2), where it could keep a
   recipe.
3. It parses a recipe inside the call. That parse writes the chunk,
   the recipes it initializes through `getOutlinedModel`, and the
   references it adds to the lists of its targets (M1 of LLP 0161 B3,
   LLP 0161 B8). The parse of an iterator cell reads only its
   definitions, chunk `U` or a Blob chunk (LLP 0160 B6). No parse
   writes a controller field: an iterator cell is not in
   `response._chunks` (L2 of LLP 0160 B2).

The proposed `EX` comparison would allow React to change the parse
step of an admitted chunk or a recipe it reaches, with no additional
row, call or controller write.

**Parse timing.** The family arguments already range over both steps.
LLP 0159 B6 gives the fill form and the subscription form of the root
and of a Promise result, and its B12–B14 and B19 use the same two
forms for each holder chunk. The slot and release lemma of LLP 0159 B15
gives the same slot value for an inline use and for a use that waits.
LLP 0158 B6 gives a cell parse before or after the row at each `b`.
LLP 0160 B4 and LLP 0161 B7 give the eager, late and deferred grant
kinds, with one value that is made once and filled before each grant.
LLP 0160 B4 states the late kind for a `then` of the program. L1 of
LLP 0160 B2 and M1 of LLP 0161 B3 do not depend on the caller. A
`then` by React is made in a job, at a step boundary of every
controller (`RJ`), which is a call in a job of LLP 0161 B7 item 4. So
the late form applies to it with the same argument.
The proposed correspondence compares the row and settled targets of
each parse form (B4) to explain agreement of slot values when first
parse timing differs across schedules. `RJ` puts each
React parse at a step boundary of every controller.

**Delivery.** The proposed delivery comparison requires one call per
React registration with the chunk value (consequence 2) and one call
to `f0` with `v`. Chunk 0 has no React entry, and LLP 0161 B5
compares delivery per registration. The open handle comparison uses the
base observations of LLP 0159 B7 and aligns controller rows and calls.

So the calls, their outcomes and the decoded value at each authored
position are the proposed observations for `Π` alone. The two-run `≈` obligation would use the base-class correspondence discussed in LLP 0159 B7 and B19.

`EX` does not prove the parse-form lemmas again. It uses them as the
family LLPs state them. It also does not pair React registrations
across runs (consequence 4), and it claims no equality of the grant
step, the grant kind or the parse step between runs.

### B4: Settled values do not change

Prose-only. The open stability obligation for chunk 0 and the admitted
chunks requires `c.value` and its decoded slots to stay fixed from
`c.status = 'fulfilled'` through the sample. Here the value of `c` includes the objects of other chunks that it
reaches by a readiness edge, but not the inside of a chunk that it
names by `$@` or holds in `C`.

*Explanation.* `c.value` is written once (LLP 0160 B3, LLP 0161 B5).
LLP 0161 B3–B6 and B11 and LLP 0160 B2–B4 trace these client steps
that write a slot of a decoded value in the domain: the parse that
makes the object, the fulfillment of a reference of that parse, a
self-reference patch of that parse, and the fill of a Blob position of
a deferred iterator cell. **Premise `WS`:** these are all the write
sites. This LLP does not search the client for others. A reference
writes `parentObject[key]`
(`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2221@f732f2ad70f3`).
`waitForReference` counts it in the dependencies of the handler of the
parse that made `parentObject`
(`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).
The chunk of that handler becomes `INITIALIZED` only when its
dependency count is zero
(`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
A2 of LLP 0161 B1 excludes the error path. A self reference is
patched before its chunk is `INITIALIZED` (LLP 0161 B11), and every
Blob position of an iterator result object is filled before its grant
(LLP 0160 B4). These are the candidate cases for placing each write before settlement.
A readiness edge from `c` to `t` makes `c` wait until `t` is
`INITIALIZED` (LLP 0161 B4), so the objects of `t` are settled first.
The accessor that the client can define on a decoded parent is made
only in development branches
(`Source packages/react-client/src/ReactFlightClient.js:2928@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3341@f732f2ad70f3`).
The program writes no decoded value (B1), the renderer writes none
(B2 item 3), and the reconciler writes no chunk field (B3, `RW`).

The open immutability obligation for `D` requires repeated renders
in one run to obtain the same result from a declared read on a settled
path. It would supply the premise of LLP 0111 B5 under client
`WS` and React `RW`.

### B5: Congruence of the declared reads

Prose-only. Take two completed schedules of one input of `D` under
`Π`. Let `≈` be the certified observation of LLP 0159 B7 with the
additions of its B12–B14, B17 and B19, and of the base class: LLP 0156
B6 and B10 for the single-shot handles and the ordinary part,
LLP 0157 B5 and B7 for each `X`, and LLP 0158 B7 for Blob leaves. It
includes the outcome of every serviced call of `Π`, by (field, reader,
ordinal). “Certified observation” names the projection and leaf
relations furnished by the cited family arguments. The general lift
still requires agreement of this projection as an L1 premise.
Two decoded values correspond when they have the same
authored position: the same path from the root, or the same path from
the same call site. Wrapper shape, wrapper identity and relation 3 of
LLP 0157 B5 are outside `≈` (LLP 0157 B7). The conditional read comparison assumes agreement of the alias
partition and each position for `Π` alone (LLP 0159 B7 and LLP 0161
B10). With renderer registrations, it requires the open `EX`
transfer of B3.

| Declared read | Congruence under `≈` |
| --- | --- |
| `x.k` for a literal key `k` on a record: an IdentifierName after `.`, or a string or numeric literal between brackets (B40) | Corresponding records have the same own fields (LLP 0107, LLP 0159 B19), so `x.k` gives corresponding values. For a key that is not an own field, each side reads the unmodified `%Object.prototype%` of its own client realm (A3). Under `OP` of B42 both give `undefined`, or both give a built-in function of their realm, for example for `constructor`: corresponding intrinsics, not SameValue when the realms differ, which only the kind tests take, with the same results (B27, B42). A key with an accessor on either side, such as `__proto__` where the host provides it, is outside. A numeric literal key is the text of its value, the same in both runs when the language fixes it, and otherwise under `NC` (B40). |
| `k in x` and `Object.hasOwn(x, k)` on a decoded plain record `x`, `k` a literal or a read scalar, and `Object.keys(x)` on an ordered record `x`, with `ks.length` and `ks[i]` of its list, `i` a list index of B41 item 4 less than `ks.length` (B41) | Corresponding records have the same own keys, and ordered records the same own keys in the same order (LLP 0107, LLP 0159 B12, B19 and B21). No write adds or deletes a key or sets a prototype after the parse (B4, `WS`). The key `ToPropertyKey(k)` is the same in both runs, with `NC` for a Number key that the language does not fix (B40). A list index is a traversal index or a Number literal whose value is fixed by F1 of B40 or the same under `NC`, and `T` checks that it is a nonnegative integer below the length before its key is made, so the key is fixed and own (B44 correction 1, B45 correction 2). Under SG and IN the two methods are the built-ins. `Object.hasOwn` reads only own keys. For a key that is not own, `in` reads the unmodified `%Object.prototype%` of each client realm (A3), which have the key in both runs or in neither under `OP` of B42. So the results are the same boolean, or lists with the same strings in the same order (B41, B42). |
| `x[k]` on a decoded plain record `x`, `k` a key operand of B41, when the key `ToPropertyKey(k)` is an own key of `x` or the `%Object.prototype%` of the client realm has no property with it (B42) | Corresponding records have the same own fields, each a data property, with corresponding values, and the key is the same in both runs, with `NC` for a Number key that the language does not fix (B40). An own key gives the corresponding values of that field, as `x.k` does. A missing key gives `undefined` in both runs under `OP`. No inherited property is read, and no getter or function of the program runs (B42). |
| `vs = Object.values(x)` on an ordered record `x` of B41, with `vs.length` and `vs[i]` of its list, `i` a list index of B41 item 4 less than `vs.length` (B43) | Corresponding ordered records have the same own fields in the same order, each an enumerable data property, with corresponding values (LLP 0107, LLP 0159 B12, B19 and B21), and no write changes them after the settled parse (B4, `WS`). Under SG and IN the method is the built-in. It takes the own keys in the order of `Object.keys` and reads the value of each own data property, with no getter and no prototype read. So the lists have the same length and corresponding values in the same order, and `vs[i]` goes only where `x.k` with the key at place `i` goes. The list is a new Array, read only by index below its length. No `OP` is needed, and `NC` only for a Number literal index whose value the language does not fix (B43, B44 correction 1). |
| `es = Object.entries(x)` on an ordered record `x` of B41, with `es.length` and `es[i]` of its list, `i` a list index of B41 item 4 less than `es.length`, and `p[0]` and `p[1]` of a pair `p` of it with the literal index `0` or `1` (B44) | Corresponding ordered records have the same own fields in the same order, each an enumerable data property, with corresponding values (LLP 0107, LLP 0159 B12, B19 and B21), and no write changes them after the settled parse (B4, `WS`). Under SG and IN the method is the built-in. It takes the own keys in the order of `Object.keys` and makes a new pair of the key and the value of each own data property, with no getter and no prototype read. So the lists have the same length, `p[0]` gives the same string as `ks[i]`, and `p[1]` gives corresponding values and goes only where `x.k` with that key goes. The list and the pairs are new Arrays, read only by index below their lengths. No `OP` is needed, and `NC` only for a Number literal index whose value the language does not fix (B44). |
| `ns = Object.getOwnPropertyNames(x)` and `ns = Reflect.ownKeys(x)` on an ordered record `x` of B41, with `ns.length` and `ns[i]` of its list, `i` a list index of B41 item 4 less than `ns.length` (B45) | Corresponding ordered records have the same own keys in the same order (LLP 0107, LLP 0159 B12, B19 and B21), and no write adds, deletes or redefines a key after the parse (B4, `WS`). Each own property is an enumerable data property with a string key, and no record has a symbol key (B45). Under SG and IN the methods are the built-ins. Both take the keys of `[[OwnPropertyKeys]]`, the first only the strings, so on these records both give the list of `Object.keys`. So the lists have the same strings in the same order. A list is a new Array, read only by index below its length. No `OP` is needed, and `NC` only for a Number literal index whose value the language does not fix (B45). |
| `a.length` and `a[i]` on a dense array `a`, `i` a traversal index, a Number literal, a BigInt literal or a string literal whose key `T` checks to be an own index of `a` (B45 correction 1) | The same length and corresponding elements (LLP 0159 B19, LLP 0112). A decoded dense array has an own data element at each index below its `length` (B45 correction 1). A traversal index is fixed, the value of a Number literal is fixed by F1 of B40 or else the same in both runs under `NC`, and a BigInt or string literal has the same value in both runs. Before the key is made, `T` checks that the value of a traversal index, a Number literal or a BigInt literal is a nonnegative integer below `a.length`, and that a string literal is the decimal digits of such an integer with no sign and no leading zero other than `"0"`. So the key is fixed (F3) and own, and the read reads no prototype. Another index, such as one out of range or not an index, a `null` or Boolean literal or a string such as `"01"` or `"length"`, is outside this element-read rule. `"length"` is an own property covered by the separate length read. A key with no own property reaches the prototype. |
| `a[x]` on a dense array `a`, and `ks[x]`, `vs[x]`, `es[x]` and `ns[x]` on a list of B41, B43, B44 or B45, with an index operand `x` that is a read scalar or a list element of B30 item 2, whose key `T` checks to be the decimal digits of a nonnegative integer below the length (B46) | Corresponding receivers have the same length and corresponding elements, with an own data element at each index below the length (B45 correction 1, B46). A read scalar operand is SameValue in both runs, and a list element is the same `Literal`, with the value of a Number literal fixed by F1 of B40 or the same under `NC`. `T` holds for a Number that is an integer below the length, or negative zero on a receiver that is not empty, a BigInt below the length, and a string of the decimal digits of such an integer with no sign and no leading zero other than `"0"`. Then the key is the same in both runs (F3) and names an own element, so the read reads no prototype and gives the element at that index, as the rows above do. Another operand, such as `NaN`, a fraction, a value not below the length, `undefined`, `null`, a boolean or a string such as `"01"`, `"-0"` or `"length"`, is outside. The reads of a pair keep the literal index `0` or `1`. |
| `m.size` and the entries of a Map in iteration order | The same size and keys in the same order with corresponding values (LLP 0159 B13 and B19, LLP 0117 for the base). A key is used as text only when `typeof` gives `string`, `number` or `bigint` (B33). |
| `s.size` and the members of a Set in iteration order | The same size and corresponding members in the same order (LLP 0159 B19, LLP 0117). A member is used as text only when `typeof` gives `string`, `number` or `bigint`, and only by the forms of B2 item 7 (B33), as for a Map key. This adds no form: a member is a read scalar of B30 item 2. |
| `typeof x`, `x === null`, `Array.isArray(x)`, `x instanceof Map`, `Set` or `Blob`, and `x instanceof Date` (B35) | The decoded kind is part of `≈`. A3 keeps `Symbol.hasInstance`, the prototypes and the globals `Map`, `Set` and `Blob` unmodified, and SG makes the globals `Array` and `Date` the built-ins (B2 item 3). IN keeps `Array.isArray` and `%Date%` unmodified. |
| A scalar `x` compared with a literal, in either order, by `===`, `!==`, `==`, `!=`, `<`, `<=`, `>` or `>=`, a BigInt `x` included (B31 for `===` and `!==`, B32 Part 3 for the other six). `String(n)` of a number, `String(x)` of a BigInt from a declared read (B33), and a concatenation of B2 item 7 | Scalars are equal by the leaf rules of LLP 0107: SameValue, and code units for strings. On two primitive operands each of these operators, `String(n)`, `String(x)` and the concatenation is a function of the values and calls no function of the program (B30 fact 7, B33). `String(n)` and `String(x)` read the global `String`, which SG makes the built-in (B2 item 3). A numeric literal, `StringToNumber` of a string that the comparison converts, which is a string against a Number or a boolean and, for a relational operator, also against `null` (F6 of B40), and `String(n)` give the same value in both runs when the language fixes them, and otherwise under `NC` (B40). So the results are the same. |
| Two read scalars `x` and `y` of B30 item 2 compared by `===`, `!==`, `==`, `!=`, `<`, `<=`, `>` or `>=` (B34) | Corresponding operands are SameValue, so they are the same values of the language (B30 fact 6). On two primitive operands that are not symbols each operator is a function of the two values, does not throw, reads no binding and calls no function of the program (B30 fact 7, B34), with `NC` for a comparison that reaches `StringToNumber` of a string whose parse the language does not fix: a string against a Number or a boolean, or against `null` by a relational operator (F6 of B40). So the results are the same boolean. |
| `d.getTime()`, `d.valueOf()`, `d.toISOString()` and the UTC getters `getUTCFullYear`, `getUTCMonth`, `getUTCDate`, `getUTCDay`, `getUTCHours`, `getUTCMinutes`, `getUTCSeconds` and `getUTCMilliseconds` of a decoded Date `d` (B35) | Corresponding Dates have the same finite time value (LLP 0133 B4, LLP 0159 B26), and no step writes it after the parse of its holder (`DW`). Under SG and IN each method is the built-in, and it is a function of the time value, for `toISOString` with `DI` (B35). So the results are the same number or string. |
| `t.length`, `t.byteLength` and `t[i]` of a decoded typed array `t`, `i` a literal or traversal index less than `t.length` (B36), or a read scalar key of B38 | Corresponding typed arrays have the same kind and the same bytes in `≈` (LLP 0107, LLP 0097), and no step changes the window, the buffer, the own properties or the prototype after the row (`TS`). Under SG and IN the length reads are the built-in getters, and an element read is `TypedArrayGetElement` on the same bytes with the same byte order (`LE`). So the results are SameValue Numbers or BigInts (B36). |
| `a.byteLength` of a decoded `ArrayBuffer` `a`, `v.byteLength` of a decoded `DataView` `v`, and `v.g(o)` or `v.g(o, b)` for one of the ten getters `g` of B37, a Number literal offset `o`, not a BigInt literal, with `o` plus the width of `g` at most `v.byteLength`, or a read scalar offset of B38, and a literal Boolean or omitted `b` (B37), or a read scalar `b` of B39 for the eight getters with more than one byte | Corresponding values have the same kind and the same bytes in `≈` (LLP 0107, LLP 0097), and no step changes the bytes, the buffer, the own properties or the prototype after the row (`TS`). Under SG and IN the reads are the built-in getters and methods, and a getter is `RawBytesToNumeric` of the same bytes with the byte order of the code. So the results are SameValue Numbers or BigInts (B37). |
| `t[x]` of B36 and `v.g(x)` or `v.g(x, b)` of B37 with a read scalar `x` of B30 item 2: for `t[x]` the key `ToPropertyKey(x)` is canonical and a valid index in bounds, and for `v.g` the value `x` is not a BigInt and `ToIndex(x)` does not throw and is in bounds (B38) | Corresponding operands are SameValue, so the key, its index and the offset are the same in both runs: each key that `T` admits with no premise, and a String offset when the language fixes its parse and otherwise under `NC` (B40). `ToPropertyKey`, `ToNumber` and `ToIndex` of a primitive read no property and call no function of the program. Under `T` the key reads an element by `TypedArrayGetElement`, and the offset reads the same bytes as in B37. So the results are SameValue Numbers or BigInts (B38). |
| `v.g(o, y)` for one of the eight getters of B37 with more than one byte, an offset `o` of B37 or B38 in bounds and a read scalar byte order `y`, and `t[x]` of B36 with a read scalar or literal `x` whose key passes the gate of B39 item 2, is canonical and is not a valid integer index (B39) | Corresponding operands are SameValue, so the flag `ToBoolean(y)`, the key and its Number are the same in both runs. The offset is as in B38, and a key that the language does not fix needs `NC` (B40). `ToBoolean`, `ToPropertyKey` and `ToNumber` of a primitive read no property and call no function of the program. The getter reads the same bytes as in B37 with that flag, with no `LE`. Under SG and `TS` the element read is `TypedArrayGetElement` with an index that is not valid, which gives `undefined` with no byte read and no prototype read. So the results are SameValue (B39). |
| `b.size` and `b.type` of a Blob | The same bytes and normalized type (LLP 0158 B7, LLP 0159 B7). The bytes need an asynchronous read and are not declared. |
| `C[i][ρ][m]` | The program puts the chunk of the same call site at the same position in both runs (B1). |
| `use(c)` on an admitted chunk | It returns only `c.value` after `'fulfilled'` (B3). Chunk 0 is not an operand: `Π` passes its value `v`, not the chunk (B1, B2 item 5). For a `$@` chunk the value is its decoded result (LLP 0161 B5), and for a site the result object of its ordinal (LLP 0160 B3, LLP 0155 B5, LLP 0157 B5, LLP 0156 B6). Corresponding chunks have corresponding values. A pending status only causes a suspension, and no value comes from it (LLP 0111 B5). |
| `r.done` and `r.value` of a result object | A designated site gives `{done: false, value: item}` or `{done: true, value: return}`. A surplus site gives `{done: true}` from a reserved extra or `{done: true, value: undefined}` from the fast path (LLP 0155 B5). Under IN, `Object.prototype` has no `value` property, so `r.value` is `undefined` for both surplus shapes. So the two reads are congruent, but the shape is not part of `≈`. |
| `m.get(k)` and `m.has(k)` on a decoded Map, `s.has(k)` on a decoded Set, `k` an admitted argument (B30 item 2) | Under IN and A3 each is the built-in method, which compares the canonicalized argument with the keys or members by SameValue. The arguments of the two runs are SameValue (B30). Corresponding collections have SameValue scalar keys and members in the same order and do not change after construction. So `has` gives the same boolean, and `get` gives `undefined` in both runs or the values of corresponding entries (B30). |

No other read is declared. In particular these are not declared: an
identity test between decoded objects, chunks or result objects; a
decoded object as a key of a Map, Set or WeakMap; an element read
`a[i]` of a dense array with an index that neither its row nor B46
admits, such as a `null` or Boolean literal, an index that is not an
integer or not below `a.length`, or a string that is not the decimal
digits of such an index. A key that is neither an own index nor the
own `length` reads `%Array.prototype%` (B45 correction 1, B46). An
arithmetic operand is outside by form even when its key names an own
index. A list
index outside B41 item 4 and B46 is also not declared. Nor are
`in`, own keys, spread or serialization of a result object; the presence reads of a record other than those of B41,
among them `x.hasOwnProperty(k)`, `for…in`, `Object.entries` and
`Object.values` of a record that is not an ordered record of B41 (B43
and B44 declare them for an ordered record),
`Object.getOwnPropertyNames` and `Reflect.ownKeys` of a record
that is not an ordered record of B41 (B45 declares them for an
ordered record), other reflection, among them `Reflect.has` and the
descriptor, symbol and prototype reads, spread and serialization,
and the reads of B41 with another receiver or key form; the own keys
of a record that is not an ordered record of B41; a method, an
iteration, a spread, a destructuring, the identity or a write of a key
list of B41, a value list of B43, or an entry list or a pair of B44,
and a read of a pair other than `p[0]` and `p[1]`; a value read of a
record with a computed key other than those of B42, among them a key
of `%Object.prototype%`; an inherited read of the row `x.k` without
`OP` of B42 or at an accessor; the reads of a Date other than the kind
tests and the reads of B35, among them its identity, a setter, a
conversion and the local-time reads; symbols; the reads of a binary
leaf other than the kind tests of any decoded value and the reads of
B36, B38 and B39, among them the buffer, the offset and the identity
of a typed array, an element write, a method, and the reads of an
`ArrayBuffer` or a `DataView` other than those of B37–B39, among them
its buffer, its offset, its identity, a setter, `getFloat16`, a getter
with an offset that is neither a Number literal nor a read scalar of
B38 or a byte order that is neither a literal nor a read scalar of
B39, a byte order of `getInt8` or `getUint8`, an offset of B38 that
fails its `T`, and an element key that is not canonical, or not fixed
without `NC` (B39, B40); the reads of a BigInt other than the generic
rows above, which are the kind tests of any decoded value and the
comparison of a scalar with a literal by the operators of its row,
among them `toString`, `toLocaleString`, a `+` with no text operand, a
tagged template, a conversion to a Number, arithmetic, object
coercion, a property read and a raw child (B2 item 7 admits a
BigInt only by the text forms of B33, B31, B32); a comparison with no
literal in which an operand is not a read scalar of B30 item 2, such
as a symbol, an object, a traversal index, text or the result of a
kind test, a comparison or a `has`, which is a choice of scope (B34
declares a comparison of two read scalars); Blob bytes; a method of an iterator other than the calls
of `Π`; any field of a chunk other than through `use`; a lookup other
than those of
B30, which includes `delete` and the other methods of a Map or a Set,
and a lookup with an object argument or an argument that is not of
the forms of B30 item 2.

### B6: The finite derivation

Prose-only. Each render of code of `PB` is an evaluation by the rules
of LLP 0111 B2. The fixed inputs are the component code, the literals
and the DOM environment. The input edges are the props `v` and `C`
and the results of `use`. The rules are the declared reads of B5,
the deterministic operations of B2 items 6 and 7, the branch tests of
B5 and the host constructors of B2 item 1. Delivery history, the
fallbacks and retained render state have no rule. The proposed
certificate must show a finite, well-founded expansion of component
calls and declared reads for the admitted input, including expansion
through arrays and results of earlier `use` positions. Each traversal
is over a finite container or `C` and each boundary has finitely many
positions. These facts bound the local rules. Termination of the full
expansion is a separate L5 obligation, since finite component
definitions alone permit recursive calls. At each reachable rule,
check its domain and the no-throw condition of `T`. Run the induction
in dependency order so the relation at the operands establishes the
next read's guard and gives its related result.

Let the **derived tree** of a run be this evaluation with each
`use(c)` replaced by the settled value of `c`. It is a tree of host
tags, text and ordered children, with no attributes. Fallbacks are not
in it. By B5 each leaf of the evaluation is related by `≈` or is a
fixed input, and each operation preserves the relation. The proposed use of LLP 0111 B3 would compare derived trees across
the two runs under that premise. It would check equal branches,
child counts, order and keys for traversals, and equal host tags
and text.

### B7: Commit correspondence for several boundaries

Prose-only. LLP 0111 B5 describes items 1–3 of its commit argument for
two sibling boundaries under one host parent. This section describes the boundary-local and host-parent-local
cases of a proposed transfer to all element trees of `PB`.

1. **The static part.** `f0` runs after chunk 0 is `INITIALIZED`, so
   `v` is settled (B4). The static part makes no `use`, so its first
   render does not suspend at the root. Its host nodes get their text
   from settled reads and are committed in the first commit. A later
   render of a static component evaluates the same elements with the
   same keys and text (B4, B6). The proposed static-part check must
   show that reconciliation preserves their placements and text after
   the first commit.
2. **One boundary.** For each `S`, items 1 and 2 of LLP 0111 B5 use only
   `S`, its primary Offscreen child, its fallback fragment and its
   retry listeners. B3 supplies the Flight half of item 1 for each
   operand of `Q`. When all operands that the run of `Q` reads are
   fulfilled, the successful primary render evaluates `Q` to its part
   of the derived tree. Each `use` position reads the same chunk in
   every render, because its path is over settled values (B4). So the
   tracked thenable of item 3 of B3 is the same chunk. A fulfilled
   chunk stays fulfilled (A2), so a revealed boundary never suspends
   again. On reveal, the fallback fragment is deleted, and its host
   nodes leave the host parent.
3. **One host parent.** A placement finds its anchor with
   `getHostSibling`. It stops at the nearest host parent and searches
   forward in fiber order through fibers that are not host fibers, and
   it skips fibers that wait for placement
   (`Source packages/react-reconciler/src/ReactFiberCommitHostEffects.js:256@f732f2ad70f3`,
   `Source packages/react-reconciler/src/ReactFiberCommitHostEffects.js:268@f732f2ad70f3`).
   The proposed transfer of LLP 0111 B5 item 3 would check each host
   parent separately across counts of boundaries and static children
   and across reveal orders. For each placement, check the sequence
   of host descendants up to the first host node on each path. These
   nodes share the host parent of `S`. Host descendants below them
   have their own parents. Check that placements insert this sequence
   before the next stable host node in fiber order, or append it, and
   that fallback deletion leaves no residual node in the final
   sample. This gives a per-parent induction over placement and
   deletion, including arrays and subtrees with several first host
   nodes. Reconciliation must preserve the order of the derived child
   list after the last required commit. LLP 0111 B5 supplies evidence
   for the two-sibling shape.
4. **Visibility and text.** As in item 3 of LLP 0111 B5: no author
   style, and the visible primary path restores the inline display
   from props, which is empty. Static nodes are not in a boundary, so
   they are never hidden. String children set the text of their host
   node at creation, and reuse can keep only the same text.
5. **Quiescence.** After every boundary has committed its primary
   (`RS` item 2), every chunk that a `use` reads is fulfilled and its
   value does not change (B4). There is no state and no other
   `render`. A later retry of a revealed boundary evaluates the same
   subtree. The proposed quiescence check would require all observed fields to
   remain stable under outstanding work.

The proposed check would compare the sampled host observation of
each run, as defined in LLP 0111 B5, with that run’s derived tree.

### B8: Equal final trees

Prose-only. **Claim.** Take an input of `D`, the program `Π` of B1,
component code of `PB` with `T`, SG (B2 item 3) for code that reads
the global `Array`, `String`, `Date`, `Object` or `Reflect`, `DW`
and `DI` of B35 as applicable for code
that makes a Date read, `TS` and `LE` of B36 for code that makes a
typed-array read, IN and `TS` of B37 for code that makes a read of
B37, the premises of B36 or B37 for code that makes a read of B38 or B39,
`NC` of B40 for code with a numeric conversion that the language does
not fix, `OP` of B42 for reads that reach the plain-record prototype,
and the other read-specific premises of B5 and the Boundary contract.
Take two schedules that complete and satisfy `RS`. The schedules can
differ in job order, flush cut, byte
partition, the interleaving of rows with calls and attachments, the
grant kinds, React renders, retries, reveals and commits, and EOF at
any time after complete receipt. The proposed comparison requires equality of the two sampled host observations.

*Explanation.* The proposed comparison starts with `≈` for `Π` alone and uses the
B3 `EX` obligation for runs with React registrations (B5).
B5 makes
each declared read congruent under `≈`, with SG for the kind tests
`Array.isArray` and `instanceof Date`, each `String` call and the
calls of `Object.hasOwn` and `Object.keys` of B41, and with
`DW` and `DI` for the Date reads of B35, and with `TS` and `LE` for
the typed-array reads of B36, and with IN and `TS` for the reads of
B37, and with the same premises for the reads of B38 and B39, and
with `NC` for each numeric conversion that the language does not fix
(B40). B6 and LLP 0111 B3 give the candidate cases for comparing derived
trees. B7 proposes the check of each sample against its derived
tree.

The claim is about the final sample only. It does not claim equal
intermediate trees, reveal order, the number of commits, timing, DOM
or Fiber identity, focus, computed style or diagnostics. The R-088
companion renderer is outside `PB`, because it uses state and a layout
effect (B2 item 3).

### B9: The reusable rule

Prose-only. The proposed B8 comparison for a family `F` and renderer class
would require the following checks:

- **L1, completed equality.** `≈F` for every legal completed schedule
  of `F`, with every serviced call of a fixed program, and stable
  under any number of extra registrations whose functions return and
  act on no Flight state, made in jobs at any step boundary (`EX` of
  B3).
- **L2, delivery.** Each React registration on a chunk that the
  renderer reads gets one call with the value of the chunk, in the
  domain of `F` widened by the reads of B3, and no React work runs
  inside a client step (`RJ` of B3).
- **L3, settlement.** The value of each such chunk is fixed from its
  fulfillment (B4).
- **L4, congruence.** Each read of the renderer is in a table like
  B5, which also states how a wrapper or an identity outside `≈F` is
  normalized or excluded.
- **L5, derivation.** A finite LLP 0111 B2 certificate with only those
  reads (B6). Establish guard agreement before applying each read's
  congruence, and match traversals by position and key.
- **L6, commit.** Relate each run's sampled container to its own
  derived tree (B7), under render service. Prove this separately
  from equality of the two derivations. A differing sample with
  the same derived tree under the admitted premises points to
  this obligation. A differing declared input or outcome must
  first be investigated at L1–L4.

For a proposed library rewrite, compare the two renderer derivations
on related completed inputs, then discharge L6 for each renderer
shape. L1–L3 cover the existing designated consumer program. A
rewrite that changes which calls are made, which returned chunks
are captured, or where submission is serviced needs its own
correspondence for those changes.

This LLP describes L1–L6 for `D` and `PB` only, and B11 describes L1–L3
again for the standalone roots `SR` from the family LLPs, and for the
inputs `SRH` with admitted hints under HD, HN, CD, HL, HE and SIR. B12
describes them for the standalone roots `SU` of LLP 0126, and for the
inputs `SUH` of LLPs 0143–0144 under the same host premises. B13
describes them for the standalone roots `SW` of LLPs 0145 and 0147–0149,
and for their inputs `SWH` with admitted hints under the same host
premises. B14 proposes the transfer of them for the standalone Blob roots `SB` of
LLPs 0127–0128 from the B8 proposal under the stated membership premises in `D`, and B15
for the standalone repeatable roots `SX` of LLP 0130 under `ΠX`. B16
gets them for `D` under the wider program class `ΠL`, with L1 from
`RJ` and `EX` for `ΠL`, and B17 under `ΠN`, with L1 from Lemmas NN
and S and `RJ` and `EX` for `ΠN`. B18 proposes the transfer of L1–L3 for `SR`, `SRH`,
`SU`, `SUH`, `SW` and `SWH` under a direct program of `ΠL` or `ΠN`,
from the outcome of each ordinal, the count of calls and the slice
transfer with nodes. B19 proposes the transfer of them for the joint roots `SJ` of
LLP 0156 B1 under a direct program, from the server facts of
LLP 0156 B2–B7 and the outcome of each call by field and ordinal.
B20 proposes the transfer of them for the inputs `SJH` with admitted hints, for the
container under HD, HN, CD, HL, HE and SIR, from B19 and the joint slice
transfer `ST-J`. B21 proposes the transfer of them for the mixed inputs `MH` of
LLP 0156 B14, for the container under the same host premises, from
LLP 0156 B14, the slice transfer `ST-M` and the client lemmas of the
route through `D`, read for the client run of the re-split. B22 proposes that
transfer in the same way for the mixed inputs `MXH` with `X` readers, from
the slice transfer `ST-X`, and B23 for the mixed inputs `MBH` with
Blob leaves, from the slice transfer `ST-B` under SI. B24 proposes the transfer of them
for the classes of LLP 0156 B15 from `ST-X` or `ST-B` with one field
and from the exact count for several Blob leaves in one return. B25
gets them for `MRFH` of LLP 0156 B16 from the slice transfer `ST-F`,
and B26 for the inputs of `MRL` through membership in `D` and for
`MRLH` of LLP 0156 B17 from `ST-F` with the text chunks. B27 proposes the transfer of them
for the inputs of `MRU` through membership in `D` and for `MRUH` of
LLP 0156 B18 from `ST-F` with the `undefined` slots. B28 proposes the transfer of them for
the inputs of `MRS` through membership in `D` and for `MRSH` of
LLP 0156 B19 from `ST-F` with the special numbers. B29 proposes the transfer of them for
the inputs of `MRK` through membership in `D` and for `MRKH` of
LLP 0156 B20 from `ST-F` with the keys and members. B30 adds the
lookups `get` and `has` to the reads of L4 for `D` and for the classes
of B21–B29. B31 proposes the transfer of them for the inputs of `MRI` through membership
in `D` and for `MRIH` of LLP 0156 B21 from `ST-F` with the BigInt
values. B32 proposes the transfer of them for the inputs of `MRG` through membership in
`D` and for `MRGH` of LLP 0156 B22 from `ST-F` with the BigInt keys
and members. B33 adds the decimal text of a BigInt from a declared
read to the reads of L4 for `D` and for `MRIH` and `MRGH`, under SG
of B2 item 3. B34 adds the comparison of two read scalars to the
reads of L4 for `D`, for the direct carries and, for the container,
for the virtual carries that read B5. B35 adds the kind test
`instanceof Date` and the value reads of a valid decoded Date to the
reads of L4 in the same way, under SG, `DW` and `DI`. B36 adds the
length and element reads of a decoded typed array to the reads of L4
in the same way, under SG, `TS` and `LE`. B37 adds the byte lengths
of a decoded `ArrayBuffer` and `DataView` and the getters of a decoded
`DataView` in the same way, under SG, IN and `TS`. B38 adds a read
scalar key of a typed array and a read scalar offset of a getter in
the same way, under the premises of B36 and B37. B39 adds a read
scalar byte order of a getter and the `undefined` result of a
canonical key that passes the gate of B39 item 2 and misses in the
same way, under the premises of B37 and B36. B40 states which numeric conversions of these reads and of
the text of B2 item 7 the language fixes, and adds `NC` for the others.
B41 adds the presence reads of a decoded plain record and the own
keys of an ordered record in the same way, under SG with `Object`.
B42 adds the value read `x[k]` of a decoded plain record with an own
or missing key in the same way, under `OP`, and makes the inherited
reads of B5, B27 and B41 read `OP`. B43 adds the value list
`Object.values(x)` of an ordered record in the same way, under SG
with `Object`. B44 adds the entry list `Object.entries(x)` of an
ordered record and the reads of its pairs in the same way, under SG
with `Object`. B45 adds `Object.getOwnPropertyNames(x)` and
`Reflect.ownKeys(x)` of an ordered record in the same way, under SG
with `Object` and `Reflect`, and bounds the index of the row of B5
for a dense array to an own index. B46 adds a read scalar or a
literal-list element as the index of a dense array and of the lists of
B41 and B43–B45 in the same way, with the own-index check of B45 in
`T` and no new premise. LLP 0111 B5 is the instance for the R-088
primary tree. The broader proposed L1–L6 correspondence remains open.

### B10: Missing obligations

Prose-only. These cases are outside B8. Each names its first missing
obligation.

- **Development profile and other builds.** L2 and L3: LLPs 0160 and
  0161 are production arguments, the development `then` wraps each
  callback in a native promise, and `trackUsedThenable` writes
  `_debugInfo` in development. React 19.3.1 and other builds have no
  source correspondence here.
- **The families outside `D`.** L1 or L2 for the input: LLP 0112
  B7–B13, LLP 0133 outside the base class, hints and authored ledger
  use need their own L1–L3. The hint-free roots `R0` and `R1` of
  LLPs 0150–0154 are in `D` when the premises of `M` of LLP 0156 B10
  hold, the ledger premise of LLP 0156 B12 among them, and B11 describes
  L1–L3 for them directly under the family premises. B11 also describes
  them for the input `R` of those families, with its admitted hint
  calls, under the host premises HD, HN, CD, HL and HE. B12 describes
  L1–L3 for the standalone roots `SU` of LLP 0126, which are in `D`
  with the premises of `M`, and for the inputs `SUH` of
  LLPs 0143–0144 with their admitted hints, under the same host
  premises. B13 describes L1–L3 for the standalone roots `SW` of
  LLPs 0145 and 0147–0149, and for their inputs `SWH` with admitted
  hints, under the same host premises. `SW` takes the ledger premise
  of LLP 0148 B2, so B13 does not claim that `SW` is in `D`. An input
  of `SW` is in `D` only with the ledger premise of LLP 0156 B12 added
  (B13 step 4). LLP 0146 is a lemma, not a family with hint rows. B14
  shows that the standalone Blob roots `SB` of LLPs 0127–0128 are in
  `D` under the benign Blob, host read, bound and ledger premises of
  LLP 0158 B1, so the proposed B8 comparison would include them. B15 shows
  that the successful standalone roots `SX` of LLP 0130 are in `D`
  under the generator, ledger, Blob and delivery premises of its
  items 1–4, for the program `ΠX`. B16 widens the program of every
  input of `D`, `SX` included, to `ΠL`, and B17 to `ΠN`. B18 proposes widening
  the program of the direct comparisons of B11–B13 to `ΠL` and `ΠN`, with
  no claim of membership in `D`. B19 proposes a comparison for the joint roots `SJ` of
  LLP 0156 B1 under the premises of that LLP. They are in `D` only
  with the premises of `M`. A joint root with an ordinary part, an
  `X` field or Blob leaves is in `D` with the premises of its base,
  and without them its first missing obligation is the ledger bridge
  for L1 (end of B19). A joint root with admitted hints before the
  first suspension (`KH` of LLP 0156 B13) is a candidate for the
  B20 container comparison, under HD, HN, CD, HL and HE. B21 proposes a comparison for the mixed
  roots with such hints `MH` of LLP 0156 B14 for the container, under
  the same host premises, with no claim that they are in `D`. B22 proposes a comparison for `MXH` in the same way, and B23 proposes a comparison for `MBH` with the added
  premise SI. B24 proposes a comparison for `MX1H`, `MB1H` and `MB1+H` of LLP 0156 B15,
  and `MBH`, `MB1H` and `MB1+H` with several Blob leaves in one return,
  in the same way. B25 proposes a comparison for `MRFH` of LLP 0156 B16, the Blob root
  fields and fresh trees of `MRF` of LLP 0159 B19 with such hints, in
  the same way, with SI when the base input has a Blob. B26 proposes including the
  inputs of `MRL` of LLP 0159 B20 in `D` and proposes a container comparison for `MRLH` of
  LLP 0156 B17 in the same way. B27 proposes including the inputs of `MRU` of
  LLP 0159 B21 in `D` and proposes a container comparison for `MRUH` of LLP 0156 B18 in the same
  way. B28 proposes including the inputs of `MRS` of LLP 0159 B22 in `D` and proposes a container comparison for `MRSH` of LLP 0156 B19 in the same way. B29 proposes including the inputs of `MRK`
  of LLP 0159 B23 in `D` and proposes a container comparison for `MRKH` of LLP 0156 B20 in the same
  way. B31 proposes including the inputs of `MRI` of LLP 0159 B24 in `D` and proposes a container comparison for `MRIH` of LLP 0156 B21 in the same way. B32 proposes including the inputs of `MRG`
  of LLP 0159 B25 in `D` and proposes a container comparison for `MRGH` of LLP 0156 B22 in the same
  way.
  The other
  standalone roots of LLP 0126 (end of B12 and B14), the other inputs
  of LLP 0130 (end of B15) and the programs outside `ΠN` (end of B16
  and B17, and the limits of B18 and B19) are not examined here.
- **Other reads.** L4: identity tests (relation 3 of LLP 0157 B5 and
  wrapper identity depend on the schedule), the shape of a result
  object, the presence reads of a record other than those of B41
  (`x.hasOwnProperty(k)`, `for…in` and the other forms of the limits
  of B41), the own keys (B41, B45), the values (B43) and the entries
  (B44) of a record that is not an ordered record of B41, reflection
  other than that of B45 (descriptors, symbols, the prototype), an
  element read of a dense array or list outside B5, B41 item 4 and
  B46 (B45 correction 1), the methods, iteration, destructuring and
  identity of a key list, a value list, an entry list or a pair, a
  value read of a record with a computed key other than those of B42
  (an inherited value, another key form or receiver), an
  inherited read without `OP` of B42 or at an accessor, the reads of a
  Date
  other than the kind tests and the reads of B35 (its identity,
  setters, conversions, local-time and locale reads, invalid Dates and
  the other methods), symbols, Blob
  bytes, the reads of binary leaves other than the kind tests and the
  reads of B36–B39 (the buffer, the offset and the identity of a
  typed array, an `ArrayBuffer` or a `DataView`, element writes,
  setters, methods, `getFloat16`, getters with an offset that is
  neither a Number literal nor a read scalar of B38 or a byte order
  that is neither a literal nor a read scalar of B39, byte orders of
  `getInt8` and `getUint8`, offsets of B38 that fail its `T`,
  element keys that are not canonical, whose `[[Get]]` reads the
  prototype chain, and element keys that are not fixed, without `NC`
  (B40), with no claim on what their `[[Get]]` reads), and the reads
  of BigInts that B5 does not declare: all reads other than the kind
  tests of any decoded value and the comparison of a scalar with a
  literal by the operators of its row, which are all eight for every
  scalar, a BigInt included (B31, B32 Part 3), the comparison of two
  read scalars by the same operators (B34), and the text forms of B33
  for a BigInt from a declared read. So a raw BigInt child, a
  conversion to a Number, arithmetic, methods, object coercion and
  property reads of a BigInt stay here, and so does a comparison with
  no literal in which an operand is not a read scalar of B30 item 2,
  such as a symbol, by scope. The lookups that B30 does not declare:
  `delete` and the other methods of a Map or a Set, and a lookup with
  an object argument or an argument that is not of the forms of B30
  item 2, such as the result of arithmetic.
- **Other renderers.** L5 and L6: nested boundaries, `use` in the
  static part, `use` on a thenable that is not an admitted chunk (React
  writes its `status`), `next()` calls in render (their count depends
  on render attempts), outcome-dependent programs, hooks other than
  `use`, attributes, `style`, event handlers, the other tags,
  hoistables, singletons, portals, custom elements, transitions,
  `Activity`, `SuspenseList`, hydration, several roots or several
  `render` calls, and error boundaries.
- **Unsuccessful runs.** L1: rejection, Rejecting X with Q64, the Q65
  pair, abort, halt, partial streams, throwing callbacks and a render
  that throws.
- **Write sites, host and React service.** `WS`, `RS`, `RW` and `EL`
  stay premises, SG of B2 item 3 for code that calls `String` or
  `Array.isArray` or tests `instanceof Date`, `DW` and `DI` of B35 for
  code that makes a Date read, SG, `TS` and `LE` of B36 for code that
  makes a typed-array read, SG, IN and `TS` of B37 for code that makes
  a read of B37, the same premises for a read of B38 or B39, `NC` of
  B40 for code with a numeric conversion that the language does not
  fix, SG with `Object` and IN for code that calls `Object.hasOwn`,
  `Object.keys`, `Object.values`, `Object.entries` or
  `Object.getOwnPropertyNames` (B41, B43–B45), SG with `Reflect` and
  IN for code that calls `Reflect.ownKeys` (B45),
  `OP` of B42 for code whose reads reach
  `%Object.prototype%` at a key that is not own, and for `SRH`, `SUH`, `SWH`, `SJH`, `MH`, `MXH`, `MBH`,
  the classes of B24, `MRFH`, `MRLH`, `MRUH`, `MRSH`, `MRKH`, `MRIH` and `MRGH` also HD, HN, CD, HL and HE. For `SB` the premises of B14 also stay, and for `SX` those
  of B15. For `ΠN`, H1–H3 and `FA` stay host premises, also for the
  direct programs of B18–B20 and the programs of B21–B29, B31 and B32. For `SRH`,
  `SUH`, `SWH`, `SJH`, the direct carries of B18 with hints and
  B21–B29, B31 and B32 SIR also stays, and for `MBH`, the classes of B24 with a Blob leaf
  and `MRFH`, `MRLH`, `MRUH`, `MRSH`, `MRKH`, `MRIH` and `MRGH` with a Blob SI. The search for
  `RW` covers only the reconciler. `RJ` uses `RS` item 1: a program that calls
  `flushSync`, `act` or another React API, or a renderer with event
  handlers or hydration, needs its own `RJ`. This LLP describes no React
  scheduling, retry or commit liveness, and no general renderer
  theorem.

### B11: Standalone roots of LLPs 0150–0154

Prose-only. **Inputs `SR`.** Let `F` be one of the families of
LLP 0150 B1, LLP 0151 B1, LLP 0152 B1, LLP 0153 B1 or LLP 0154 B1, and
let `g0` be its generator with no hint call: the body of `g` without
the calls before the first suspension (LLP 0144 B1). An input of `SR`
is `R0 = {h: null, sequence: g0}` or `R1 = {sequence: g0}` of the B1 of
`F`, with the producer, transport and service premises of `F`, in the
pinned production build with the ledger flag on and no authored
ledger use (the B2 of `F`, LLP 0148 B2). Let `s = 1` be the stream ID
and `M` the number of items of `F` (LLP 0155 B1). The input `R` of
`F`, with the hint site at `h` and the hint calls of `g`, is not in
`SR`. It is in `SRH` below, with more host premises.

**Program `ΠS`.** This is `Π` of B1 for one single-shot field:

1. One path-D registration `then(f0)` on chunk 0, made after
   `createFromNodeStream` returns.
2. `f0` gets the decoded root `v`. It reads `v.sequence` once, which
   is the iterator `it` (step A3 below). It makes a fixed number
   `c ≥ 0` of no-argument calls `it.next()`, and it stores the chunk
   of call `k` in `C` at the position (1, 1, `k`). Then it calls
   `render(e)` once, as in B1.
3. Nothing else, as in B1 item 3.

`c` can be larger than `M + 1`. There is no factory call: the start
row is `x`, and the value of chunk `s` is the iterator itself
(P2 of LLP 0155 B1). `ΠS` has one reader and calls with no argument,
so P2 and P3 of LLP 0155 B1 hold. Its counts are fixed before the
schedule, so P8 holds. `RS`, `PB` and `T` are those of B1 and B2.

**Membership in `D`.** `g0` is admitted by LLP 0156 B1 for its field
(LLP 0156 B9 names this form). The joint covered domain of LLP 0134
admits a root with one generator field and any finite ordinary part,
also none or the one leaf `null`. So, with the premises of `M`,
an input of `SR` is `M` of LLP 0156 B10 with `k = 1`. B1 uses the
same step: a single-shot `MB1`, one field as the only root field, is
`M` with `k = 1`. `MRF` of LLP 0159 B19 admits zero new fields. So `SR` is in
`D`, under whose premises the proposed transfer would apply B8 to `SR`. The rest of this
section is a second explanation of L1–L3 for `SR`. It uses the family
LLPs and the pinned client, with the family premises in place of the
premises of `M` and `MRF`, and it does not use LLPs 0134, 0156, 0159
or 0161.

**The word.** The regular word of `R0` is `W0` of the B2 of `F`: the
start row of `s`, the root model row with the member `"h":null`, the
item blocks and the return block (LLP 0126 B2, LLP 0150 B2, LLP 0151
B2–B3, LLP 0152–0154 B2–B3). The root row holds the by-value marker of
`s` (LLP 0126 B2). The word of `R1` has the same entries, with no `h`
member in the root row (LLP 0150 B2, LLP 0151 B2). Neither word has a
hint row. The client dispatches the rows in order, each once (P1 of
LLP 0155 B1).

**Root acquisition.** **Proposed claim A.** For `SR` under `ΠS`, the
proposed correspondence requires chunk 0 to become `INITIALIZED` in its first parse, with a
new record `v` that has the own fields of the root in order: `h` with
`null` for `R0`, and `sequence` with the iterator `it` of the handle.
The parse waits on no chunk and makes no reference.

*Explanation.*

1. `createFromNodeStream` makes the response, adds its stream
   listeners and then returns `getRoot(response)`
   (`Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:94@f732f2ad70f3`,
   lines 144 and 147). `getRoot` calls `getChunk` for ID 0
   (`Source packages/react-client/src/ReactFlightClient.js:546@f732f2ad70f3`).
   The map of chunks is empty and the response is not closed, so
   `getChunk` sets a new `PENDING` chunk 0
   (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
   line 1986). No row precedes it: this LLP takes as part of `EL` that
   a Node `Readable` emits `data` only from a later job, never inside
   the `on('data', …)` call at line 79 of `ReactFlightDOMClientNode.js`.
2. The start row `x` at `s` calls `startAsyncIterable` with
   `iterator` true
   (`Source packages/react-client/src/ReactFlightClient.js:6079@f732f2ad70f3`).
   It makes the controller and the iterable, calls the async-iterator
   method of the iterable once and passes the result `it` to
   `resolveStream`
   (`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
   line 4228). The start row is the first regular row, and the program
   holds only chunk 0, so no step looked up `s` before. So
   `resolveStream` makes a new `INITIALIZED` stream chunk with the
   value `it`
   (`Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`).
   This is item 1 of J of LLP 0151 B4.
3. The root row calls `resolveModelChunk` on the `PENDING` chunk 0
   (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   The parse of chunk 0
   (`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`)
   revives `null` as itself and the marker of `s` in the default case
   of `parseModelString`
   (`Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`).
   `getOutlinedModel` finds chunk `s` `INITIALIZED`, with an empty
   path, and returns `it` through `createModel`, which returns its
   model for a key other than `then`
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   It makes no handler and no reference, and it adds no listener. So
   the parse ends `INITIALIZED`, and chunk 0 is never `BLOCKED`.

These steps explain the proposed `v.sequence` read: `it`, the one
iterator of the handle (P2 of LLP 0155 B1).

**Delivery of the root.** **Proposed claim B.** The root delivery
obligation is one call of `f0` with `v` and no rejection callback on
chunk 0.

*Explanation.* By cases on the state of chunk 0 at `then(f0)`
(`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:365@f732f2ad70f3`):

- **`PENDING`.** `then` appends `f0` to the resolve list. The root row
  finds the list, initializes chunk 0 at once (lines 1034–1040 of the
  same file) and, the chunk being `INITIALIZED` (Claim A), calls each
  entry of the list once with `v`
  (`Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
- **Recipe.** `then` initializes chunk 0 and then calls `f0` once with
  `v`.
- **`INITIALIZED`.** `then` calls `f0` once with `v`.

The list of chunk 0 has no other entry: `ΠS` registers only `f0`,
React never holds chunk 0 (B2 item 5), and no regular row of `SR`
other than the root row names ID 0, so no parse puts a reference on
it. A hint row has an empty ID, but the hint case ignores the ID
(`Source packages/react-client/src/ReactFlightClient.js:6013@f732f2ad70f3`).
Chunk 0 never errors. The root row precedes EOF under complete
receipt.

**EOF.** At the end of the stream `close` runs
(`Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`).
With the `unstable_allowPartialStream` option it takes the branch at
line 6579 of the same file, which this LLP does not trace, so the
claim is for a client made without that option. Then `close` calls
`reportGlobalError`
(`Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`).
Before its sweep, that function calls `resolveLedgerTotalsAtClose`
(line 1574 of the same file). The pinned ledger flag is on, so that
function reads `response._ledgers` and does nothing more when it is
`null`
(`Source packages/react-client/src/ReactFlightClient.js:4466@f732f2ad70f3`,
line 4471). The constructor sets `_ledgers` to `null` (line 3443 of
the same file), and only `getResponseLedgers` changes it
(`Source packages/react-client/src/ReactFlightClient.js:4445@f732f2ad70f3`,
line 4448). `getResponseLedgers` has six call sites. One is in the
model string case `$y`, inside its flag test (lines 3117–3120 of the
same file). The other five are in `resolveLedgerType`,
`resolveLedgerTotal`, `resolveUnitDeclaration`, `resolveLedgerDelta`
and `resolveUnitReferences` (lines 4540, 4545, 4608, 4644 and 4722).
Each of these five functions has one caller, the flag branch of the
row tag `K`, `Y`, `Q`, `Z` or `F` (lines 6090, 6097, 6104, 6111 and
6118). The rows of `SR`
have the tags `x`, `T` and `C` or no tag, and no model string is
`$y` (LLP 0148 B2 item 9, which the B2 of `F` carries to `F`). So
`_ledgers` is `null` at EOF, and this step changes nothing. Then the
sweep calls `settleChunkOnClose` on each entry of
`response._chunks`
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
That function errors a `PENDING` chunk, and it changes an
`INITIALIZED` chunk only when its `reason` is not `null` (line 1557):
then it calls `reason.error`. It leaves a chunk in any other state
unchanged. For `SR` the entries are these:

- **Chunk 0.** If it is still a recipe at EOF, the sweep leaves it.
  If it is initialized, its `reason` is `null`: its parse ends in
  `completeChunkInitialization`, which sets `reason` to `null` and,
  with no handler and no waiting listener, initializes the chunk with
  the reason `null`
  (`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
  lines 1262 and 1334,
  `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
  So the sweep does not change chunk 0.
- **Chunk `s`.** It is `INITIALIZED` with the controller as its
  `reason`
  (`Source packages/react-client/src/ReactFlightClient.js:969@f732f2ad70f3`,
  line 985). So the sweep calls `error` of the controller. The row
  `s:C` precedes EOF (P1 of LLP 0155 B1). Its dispatch calls `close`
  of the controller (line 4255 of the same file), which sets `closed`
  (`Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`).
  So `error` returns at once
  (`Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`).
- **Other entries.** These are the definition chunks and the writer
  `U`. Claim B does not use them, and this LLP does not trace their
  `reason` at EOF. The cells are not in `response._chunks` (L2 of
  LLP 0160 B2), and their outcomes come from LLP 0155 B5.

The root grant is in the dispatch of row 0 or in the `then` call of
`ΠS`. Neither is a step of the controller, so `f0` and its calls run
at a step boundary of the controller, as B2–B5 of LLP 0155 need. The
claim agrees with LLP 0161 B5 for `SR` through the membership above.

**Site delivery (L2 for the sites).** Each call of `ΠS` returns the
chunk of its site by LLP 0155 B2–B5: cell `k − 1` for `k ≤ M + 1` and
for a surplus call reserved before the latch, or a fast-path chunk.
LLP 0160 B1 item 1 takes the designated and surplus sites of the
handle of `F`. With `R0` or `R1` the handle has the same rows at `s`
and the same definition rows as with `R`: the hint rows are not
regular rows, and the erasure of LLP 0151 B7 and LLP 0143 B6 leaves
the regular word `W0`. LLP 0160 B2–B7 read only those rows, the
controller and `then`. These cases explain the proposed delivery of
one call with its result object per registration with a resolve function,
by the eager or late grant paths of LLP 0160 B3–B4. There is no Blob, so there is no
deferred grant. The premises are NS, SV, IN and H1–H3 of LLP 0160 B1
and P1–P8 of LLP 0155 B1.

**L1: completed equality for `ΠS` alone.** Take two completed
schedules of one input of `SR` under `ΠS`, with any byte partition,
flush cut, interleaving of rows with calls and `then` calls, and EOF
after complete receipt. Let `≈S` be the observation of the root
contents and of the outcome of every serviced call, by ordinal. The
proposed comparison requires agreement on these components:

- **Root.** Claim A gives the same own fields in the same order.
  `v.sequence` is the handle, and its wrapper identity is outside
  `≈S`, as in B5.
- **Calls through `M + 1`.** The outcome law of LLP 0155 B5 gives item
  `k` at call `k ≤ M` and the terminal at `M + 1`. A text item is its
  string (LLP 0151 B8 with LLP 0143 B6). A record item is
  `{done: false, value: oi}`, where `oi` is the observation of `yi`
  (LLP 0151 B4). The terminal is done with `undefined` for LLPs 0150
  and 0151 (LLP 0151 B8), with `r` for LLP 0152 (LLP 0152 B4), with a
  new record `o` that is the observation of `r` for LLP 0153
  (LLP 0153 B4), and with the long string for LLP 0154 (LLP 0154 B4).
- **Surplus calls.** Done with `undefined` (LLP 0155 B5). The wrapper
  shape is outside `≈S`.
- **The calls.** By P8 both runs make the same calls in the same
  order (LLP 0155 B9).

These are source explanations, the S cells of the matrix. Completion is a
premise, as in B8: both schedules complete and SV holds. Settlement
of each site after complete receipt is the proposed transfer from LLP
0151 B8, LLP 0152–0154 B7 and LLP 0155 B3–B5 under SV. No model result is a
premise: not LLP 0151 B11–B13, LLP 0152 B6 and B11–B14, LLP 0153
B11–B14, LLP 0154 B11 or LLP 0155 B10–B17. Those prove completion of
model states under the fairness of the models, and they give no
source liveness and no callback delivery.

**`RJ` for `SR`.** The argument of `RJ` in B3 provides the candidate cases here. Its
one input-dependent step is that the client calls no React DOM
dispatcher. `SR` has no hint row: `h` of `R0` is `null`, `g0` makes no
hint call, and every progress reaction of `F` runs after a suspension
and makes no hint call (LLP 0151 B1). So a client step reaches only
`f0` and the functions `noop`, `onResolution` and `settle` of React.
`f0` calls `render` last.

**`EX` for `SR`.** The proposed transfer of `EX` from B3 uses these
parse forms in place of those of LLPs 0158 and 0159:

- The root has one form. It completes in its first parse, with no
  wait, in the fill of row 0 or in the `then` call of `ΠS`
  (Claim A). React never registers on it.
- A cell has the fill form or the late form (L1 and L4 of LLP 0160 B2,
  LLP 0160 B4). A record item cell reads only its definition chunks,
  which are `INITIALIZED` before its yield row and stay so (J item 3
  of LLP 0151 B4). The terminal cell reads the writer `U` of
  LLPs 0152–0154, which is dispatched before `C`, waits on no pending
  dependency and initializes once (LLP 0152–0154 B4). Only the
  terminal cell reads `U`, and only the record writer makes an object
  `o`, once (LLP 0155 B1 and B6).

The proposed parse correspondence compares the rows and settled chunks
read after receipt and requires the same value at each parse boundary. React changes
only the step of a parse. React makes no call, so the site law sees
only the calls of `ΠS`.

**L3 for `SR`.** The proposed B4 transfer covers chunk 0 and the admitted
chunks of this input. For `SR` the write sites of the premise `WS` are fewer: each
parse finds every chunk that it names `INITIALIZED` or initializes it
at once (Claim A, LLP 0151 B4, LLP 0152–0154 B4), so no parse of `SR`
makes a reference, and each decoded slot is written in the parse that
makes its object, before the status of its chunk is set. `WS` stays a
premise for client writes that the cited arguments do not trace.

**Proposed claim.** The B5–B8 transfer to establish concerns `SR` with `ΠS` in place of `Π` and `≈S` in
place of `≈`. Take an input of `SR`, `ΠS`, code of `PB` with `T`, and
two schedules that complete and satisfy `RS`. The proposed comparison requires equality of the two sampled host observations. *Explanation.* L1 and Claims A and B above,
`EX` for `SR`, then B5, B6 and B7 as in the argument in B8.

**Inputs with hints `SRH`.** Let `SRH` be the inputs `R` of the
B1 of `F`, with the hint calls that it admits: the calls of `S` at
field `h` and the calls of `g` before its first suspension (LLP 0144
B1), with admission D of LLP 0142 B1, so no hint string begins with
`$`. Take the premises of `SR`, the program `ΠS`, and these host
premises for the React DOM side:

- **HD, dispatcher.** The client realm loads one copy of `react-dom`.
  At each hint dispatch `ReactDOMSharedInternals.d` is the dispatcher
  that the pinned DOM client installs
  (`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5198@f732f2ad70f3`),
  and its previous dispatcher is the default one, whose hint methods
  are `noop`
  (`Source packages/react-dom/src/ReactDOMSharedInternals.js:34@f732f2ad70f3`).
  So no Fizz or other dispatcher is installed in the realm.
- **HN, host calls.** Each DOM call that a hint method makes returns
  normally and runs no code of the program, of the client or of React
  inside the call: no synchronous mutation-event listener, no custom
  element, no synchronous `load` or `error` event and no accessor on
  the document. The DOM calls of a commit of the root also run no
  code of the program or of the client. `document.head` exists
  when the global document is not `null`.
- **CD, container.** Let `CN` be the container of `RS` item 1, `HEAD` the
  head of the global document and `Σ` the selector
  `link[rel="stylesheet"][data-precedence],style[data-precedence]`
  that `insertStylesheet` reads. At each hint dispatch, `CN` is not `HEAD`
  and not an ancestor of `HEAD`. `CN` does not match `Σ`. A container that
  is not in the global document satisfies the first condition.
- **HL, listener context.** The realm has no React root other than
  the root of `RS` item 1. No code other than React DOM inserts a
  node that React DOM made for a fiber of that root. At each `load`
  or `error` event of an element that a hint inserted, that element
  is in the global document, and it is the `target` of the event.
  The properties that the React listener reads on the event and on
  the nodes have their host values and run no code: no code of the
  program or of the client defines or writes `target`, `srcElement`
  or `type` of the event, or `correspondingUseElement`, `nodeType` or
  `parentNode` of a node.
- **HE, later host effects.** Before the sample, no host code that a
  hint causes writes a node of the container, calls the program, the
  client or a React API, or schedules work on the root. This code is
  the code of a resource that a hint loads, each listener or observer
  of the program or of the host that the new elements or their
  insertion reach (for example a `MutationObserver` callback on the
  head, or a `load` listener on the document), and the host handling
  of a rejection of the promise that `S` makes. The React listeners
  and handlers of the new elements are not in HE: Claim `RL` explains
  them inert under HL.

**Stable receipt for `SRH`.** Take also SIR of B21 for the run of
`R`. The run of `R` has hint rows, so its input chunks are not the
bytes of the word of `R0` or `R1`. The client keeps a row that spans
input chunks as views of the earlier chunks and reads them only at
the completion of the row (B21, the paragraph after SIR). Under SIR
each regular completion in the run of `R` reads the bytes of its row
of `W0`, and each hint completion the bytes of its hint row. So P1 of
LLP 0155 B1 holds for the run of `R` with the rows of `W0`. B11 takes
SIR as a premise and does not read it from the delivery premises of
`F`. The inputs of `SR` and `SRH` hold no binary leaf (B36,
carries), so no step and no declared read of `PB` reads a binary value
after the completion of its row, and B11 needs no premise for that
time.

**The word and the calls.** With the hint rows erased, the regular
word of a run of `R` is `W0`, each row once and in order (LLP 0143 B6
with its re-split, LLP 0144 B5, LLP 0151 B7). LLP 0155 B1 and
LLP 0160 B1 item 1 take `F` with all the inputs that it admits, `R`
included. The proposed transfer for `R` uses the delivery, outcome and
L1 conditions above. Proposed claims A and B depend only on the regular
rows and chunk 0, and the hint case ignores the row ID. The common root
row explains the expected `h` value of `null`. The ledger step of the EOF sweep also changes
nothing for `R`: a hint row has the tag `H`, and by admission D no
hint string begins with `$`, so no hint row reaches
`getResponseLedgers`.

**Proposed `RJ-H` condition.** Under HD, HN and CD, the proposed check
would constrain the code that a hint row runs as follows. The code
inside a client step does these things only:

1. It renders nothing, commits nothing and schedules no React work.
   No call reaches `scheduleUpdateOnFiber`, `ensureRootIsScheduled`,
   a flush of sync work, `queueMicrotask` or the Scheduler.
2. It reads, writes and registers on no chunk, and it calls neither
   the client nor the program.
3. It writes no node in the subtree of the container.
4. It returns normally.

*Explanation.*

1. **Client part.** The hint case passes the row to `resolveHint`
   (`Source packages/react-client/src/ReactFlightClient.js:6013@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:4405@f732f2ad70f3`).
   `parseModel` parses the JSON and revives it
   (`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
   By admission D no string begins with `$`, so each string returns at
   line 6525, no array starts with the element tag, and revival reads
   no chunk. It writes only the new parsed values. The profile has no
   tee, so there is no reader context and `dispatchHint` runs directly
   (LLP 0142 B8,
   `Source packages/react-client/src/forks/ReactFlightClientConfig.dom-node.js:19@f732f2ad70f3`).
2. **Dispatch.** `dispatchHint` reads `ReactDOMSharedInternals.d` and
   calls one of its methods `D`, `C`, `L`, `m`, `X`, `S` or `M` with
   values of the model
   (`Source packages/react-dom-bindings/src/shared/ReactFlightClientConfigDOM.js:19@f732f2ad70f3`,
   lines 24–103). It never calls `f`, the flush of sync work, or `r`.
   By HD each method first calls the previous method, which is `noop`.
3. **Method bodies.** Each method then reads the global document that
   the module fixed at load
   (`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5243@f732f2ad70f3`).
   If it is `null`, the method returns. Otherwise the body (lines
   5248–5615 of that file) does only these things:
   - it builds strings and escapes them for a selector
     (`Source packages/react-dom-bindings/src/client/escapeSelectorAttributeValueInsideDoubleQuotes.js:15@f732f2ad70f3`);
   - it reads the document with `querySelector` and
     `querySelectorAll`;
   - it reads and writes the module sets `preconnectsSet` and
     `preloadPropsMap`, and the resource maps of the document, which
     `getResourcesFromRoot` adds as an own property of the document
     (`Source packages/react-dom-bindings/src/client/ReactDOMComponentTree.js:360@f732f2ad70f3`);
   - it makes at most one new `link` or `script` element. It sets the
     props on it with `setInitialProperties` and the tag `link`, also
     for a `script` element
     (`Source packages/react-dom-bindings/src/client/ReactDOMComponent.js:1095@f732f2ad70f3`),
     which also adds React listeners for `error` and `load` to that
     element
     (`Source packages/react-dom-bindings/src/client/ReactDOMComponent.js:1403@f732f2ad70f3`).
     `setInitialProperties` calls `setProp` for each prop that is not
     `null` or `undefined`, and `setProp` can call
     `trackHostMutation` of the reconciler (line 983 of
     `ReactDOMComponent.js`). It marks the element as hoistable. For
     `L` with `as` equal to `style` it also marks the element as
     pending load and sets `onload` and `onerror` to one function that
     clears that mark (lines 5356–5361 of `ReactFiberConfigDOM.js`).
     For `S` it makes a native promise `_p` whose executor only sets
     `onload` and `onerror`, and it adds two listeners (lines
     5478–5487);
   - it inserts at most that one new element: with `appendChild` on the
     head, or for `S` with `insertStylesheet`, after the last node of
     the same precedence, at the parent of a node that matches `Σ`,
     or first in the head
     (`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:6095@f732f2ad70f3`).

   None of these calls a function of the Scheduler, of the client or
   of the program. The only function of the reconciler that they call
   is `trackHostMutation`, which writes one module variable and calls
   nothing (`Mutation tracking` below). A promise executor that only
   sets handlers queues no job. With HN, the DOM calls run no other
   code. This gives items 1 and 2.
4. **Disjointness.** Let `Sub` be the set of `CN` and its descendants.
   The invariant is that no node of `Sub` matches `Σ`. `CN` is empty
   at `createRoot`, and only the root writes the container (`RS`
   item 1). So until the first commit `Sub` holds only `CN`, and by CD
   `CN` does not match `Σ`. A commit inserts into `Sub` only the
   elements and text of `PB`, whose tags are not `link` or `style`
   (B2 item 1). A hint inserts one new node `n` as a child of a
   parent `P`. `P` is `HEAD`, or the parent of a node `q` that
   `querySelectorAll` on the global document returns for `Σ`. By CD,
   `HEAD` is not in `Sub`. By the invariant, `q` is not in `Sub`. A
   child of a node of `Sub` is in `Sub`, so `P` is not in `Sub`. A
   node becomes a descendant of `CN` only when it is inserted under a
   node of `Sub`. So the insertion leaves `Sub` unchanged, `n` is not
   in `Sub` in this case. The proposed invariant would carry that result across hints. After that only
   the root writes the container, and it inserts only the nodes of
   its fibers, so `n` stays outside `Sub` until the sample. This gives
   item 3.
5. **Return.** Item 4 is HN with the steps above. The escape covers
   only newline, quote and backslash. Whether a host selector parser
   accepts a string with U+000D or U+000C is not traced here, and HN
   covers it.

**What render and commit read.** A text search of
`ReactFiberConfigDOM.js` at the pin finds `preloadPropsMap`,
`preconnectsSet` and `getResourcesFromRoot` only in the hint methods
and in `getResource`, `acquireResource` and `suspendResource`
(`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5631@f732f2ad70f3`,
`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5945@f732f2ad70f3`,
line 6653 of the same file). The reconciler calls these only for a
`HostHoistable` fiber
(`Source packages/react-reconciler/src/ReactFiberBeginWork.js:1983@f732f2ad70f3`,
`Source packages/react-reconciler/src/ReactFiberCommitWork.js:4765@f732f2ad70f3`,
lines 2090–2164 of the same file). `PB` has no such fiber (B2 item 1).
The new elements have no fiber and are outside the container, and B7
takes each host parent and anchor from the fibers of the root. No
component of `PB` reads the document (B2 item 3). Those source cases motivate checking that hint writes leave the
reads of renders and commits of `PB` unchanged. The search is a text
search, as the one for `RW` in B3.

**Mutation tracking.** `trackHostMutation`
(`Source packages/react-reconciler/src/ReactFiberMutationTracking.js:45@f732f2ad70f3`)
calls nothing. `enableViewTransition` is `true`
(`Source packages/shared/ReactFeatureFlags.js:103@f732f2ad70f3`), so
it sets the module variable `viewTransitionMutationContext` to `true`
and does not write `rootMutationContext`. Only the push and pop
functions of the same module (lines 18–43), `ReactFiberCommitWork.js`
and `ReactFiberApplyGesture.js` read these variables. A commit starts
its mutation pass at the `HostRoot` case, which calls
`pushRootMutationContext` before any other access
(`Source packages/react-reconciler/src/ReactFiberCommitWork.js:2297@f732f2ad70f3`).
That call sets `viewTransitionMutationContext` to `false`, and also
`rootMutationContext`, because `enableDefaultTransitionIndicator` is
`__EXPERIMENTAL__` (line 121 of `ReactFeatureFlags.js`) and the pinned
channel is experimental (LLP 0148 B2). The `HostRoot` case ends with
`popMutationContext(false)` and then reads `rootMutationContext`
(lines 2347 and 2351 of that file). The other pushes, reads and pops
of `ReactFiberCommitWork.js` are in the `HostPortal` case (lines
2361–2391) and the `ViewTransitionComponent` case (lines 2629–2661)
of the same traversal. Each runs only for a fiber with its tag. `PB`
has no portal and no `ViewTransition` (B2 item 1), so in a commit of
the root of `RS` item 1 only the `HostRoot` case reads or writes the
two variables. The
work loop calls the functions of `ReactFiberApplyGesture.js` only in
`applyGestureOnRoot`, `flushGestureMutations` and
`flushGestureAnimations`, for a gesture lane
(`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3602@f732f2ad70f3`,
lines 4385–4523), and `PB` and `Π` start no gesture transition (B2
item 3, `RS` item 1). A hint runs
only inside a client step. No client step runs inside a commit: a
commit runs in a job (`RJ`), it calls no code of the program (B2
item 3), and its DOM calls run no code of the program or of the
client (HN). The proposed interference check uses the reset by
`pushRootMutationContext` before the commit reads the variable.

**Later effects.** A `load` or `error` event of a new element runs its
React listeners and, for `L` and `S`, the handlers of item 3 of the
argument of `RJ-H`. A resource that a hint loads, and listeners and
observers of the program or of the host, can run code. These run in
host tasks or jobs. This LLP takes as part of `EL` that a host task
that dispatches an event also starts only when no other code of the
realm runs. So none of them is inside a client step. Claim `RL`
describes the conditions under which the React part is inert under HL. HE is the premise that
the host part does not change the sample. A stylesheet that a hint
loads can change the computed style of the container, which B8 does
not compare.

**Proposed `RL` condition.** Under HL, check that the React code run
by a `load` or `error` event of an element `n` inserted by a hint leaves
nodes and the reads of render and commit unchanged, omits program and
client calls, invokes only `batchedUpdates` in the reconciler and
schedules no React work.

*Explanation.*

1. **Listeners.** The React listeners on `n` are the two that
   `setInitialProperties` adds with `listenToNonDelegatedEvent` and
   the flag `IS_NON_DELEGATED`
   (`Source packages/react-dom-bindings/src/events/DOMPluginEventSystem.js:346@f732f2ad70f3`),
   the two listeners of `S` and the handlers `onload` and `onerror`
   of `L` and `S` (item 3 of the argument of `RJ-H`). React DOM adds a
   listener for every event only to a root container, and to the
   document only for `selectionchange` (`listenToAllSupportedEvents`,
   line 432 of `DOMPluginEventSystem.js`). By HL the only root
   container is `CN`. `CN` is not an ancestor of `n` (item 4 of the
   argument of `RJ-H`), so the event does not reach a listener of `CN`.
2. **Wrapper.** `load` and `error` have the default priority, so the
   listener is `dispatchEvent` itself, with `n` as its target
   container
   (`Source packages/react-dom-bindings/src/events/ReactDOMEventListener.js:94@f732f2ad70f3`,
   lines 157 and 312). If `_enabled` is `false`, it returns.
3. **Target.** `findInstanceBlockingEvent` gets the target with
   `getEventTarget` (line 240 of `ReactDOMEventListener.js`). That
   function reads `target` of the event, `srcElement` only when
   `target` is falsy, and `correspondingUseElement` and `nodeType` of
   the target
   (`Source packages/react-dom-bindings/src/events/getEventTarget.js:17@f732f2ad70f3`).
   By HL these reads run no code and give host values, and the target
   is `n`. `n` is a `link` or `script` element, not a text node or an
   SVG element, so the function returns `n`.
   `findInstanceBlockingTarget` (line 248 of
   `ReactDOMEventListener.js`) sets `return_targetInst` to `null` and
   calls `getClosestInstanceFromNode` on `n`
   (`Source packages/react-dom-bindings/src/client/ReactDOMComponentTree.js:136@f732f2ad70f3`).
   `enableInternalInstanceMap` is `false` (line 174 of
   `ReactFeatureFlags.js`), so that function reads the React keys of
   `n` and then `parentNode` and the React keys of each ancestor
   (lines 141–166 of `ReactDOMComponentTree.js`). By HL the
   `parentNode` reads run no code. The function returns a fiber only
   when `n` or an ancestor of `n` holds the key of a fiber or of a
   root container. Only
   `precacheFiberNode` and `markContainerAsRoot` set these keys
   (lines 94 and 113 of `ReactDOMComponentTree.js`). The hint path
   calls neither, so `n` holds no key. By HL, `n` is in the global
   document, so each ancestor of `n` is in it too. A node with a
   container key is a root container, which is `CN` by HL. A node with
   a fiber key is a node that React DOM made for a fiber of the root.
   By HL, only React DOM inserts such a node, under `CN` or under
   another such node, and only the root writes the container (`RS`
   item 1). So each such node in the document is in `Sub`. An
   ancestor of `n` in `Sub` would put `n` in `Sub`, and item 4 of the
   argument of `RJ-H` excludes that. So the function returns `null`, and
   `dispatchEvent` calls `dispatchEventForPluginEventSystem` with the
   target `null`. `clearIfContinuousEvent` has no case for `load` or
   `error`.
4. **Plugins.** With `IS_NON_DELEGATED`,
   `dispatchEventForPluginEventSystem` skips the search for an
   ancestor root and calls `batchedUpdates` with
   `dispatchEventsForPlugins`
   (`Source packages/react-dom-bindings/src/events/DOMPluginEventSystem.js:589@f732f2ad70f3`,
   lines 694–702 and 325). That function calls `getEventTarget`
   again (line 332), with the reads of item 3. The flag is in
   `SHOULD_NOT_PROCESS_POLYFILL_EVENT_PLUGINS`
   (`Source packages/react-dom-bindings/src/events/EventSystemFlags.js:26@f732f2ad70f3`),
   so `extractEvents` (line 102 of `DOMPluginEventSystem.js`) skips
   the polyfill plugins. It runs `SimpleEventPlugin`, and it runs
   `ScrollEndEventPlugin` only when `enableScrollEndPolyfill` is on
   (line 192). That flag is `__EXPERIMENTAL__`
   (`Source packages/shared/ReactFeatureFlags.js:111@f732f2ad70f3`),
   and the pinned channel is experimental, so both plugins run.
   `enableCreateEventHandleAPI` is `false`, so `SimpleEventPlugin`
   collects listeners only with `accumulateSinglePhaseListeners`
   (`Source packages/react-dom-bindings/src/events/plugins/SimpleEventPlugin.js:61@f732f2ad70f3`,
   line 717 of `DOMPluginEventSystem.js`). It reads `type` of the
   event for that call (line 229 of `SimpleEventPlugin.js`), which by
   HL runs no code. From the target `null` that function returns an
   empty list, and the plugin adds nothing to
   the queue. `ScrollEndEventPlugin`
   (`Source packages/react-dom-bindings/src/events/plugins/ScrollEndEventPlugin.js:123@f732f2ad70f3`)
   passes its flag test (line 132). For an event other than
   `scrollend` it writes its module state only in the capture phase,
   and then it returns (lines 138–168). The listener of item 1 is not
   a capture listener (line 359 of `DOMPluginEventSystem.js`), so for
   `load` and `error` the plugin returns at line 168 with no write.
   `processDispatchQueue` gets an empty queue and calls nothing.
5. **Batching.** The `batchedUpdates` of React DOM sets
   `isInsideEventHandler`, calls the `batchedUpdates` of the
   reconciler, which only calls its argument
   (`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1831@f732f2ad70f3`),
   then clears the flag and calls `finishEventHandler`
   (`Source packages/react-dom-bindings/src/events/ReactDOMUpdateBatching.js:46@f732f2ad70f3`,
   line 27). That function flushes sync work only when
   `needsStateRestore` is `true`
   (`Source packages/react-dom-bindings/src/events/ReactDOMControlledComponent.js:55@f732f2ad70f3`).
   Its two variables are set only by `enqueueStateRestore` (line 43
   of that file). The only caller of that function is
   `createAndAccumulateChangeEvent`
   (`Source packages/react-dom-bindings/src/events/plugins/ChangeEventPlugin.js:48@f732f2ad70f3`).
   That runs in the `extractEvents` of the plugin, inside
   `dispatchEventsForPlugins` and so inside a `batchedUpdates` call,
   or in `manualDispatchChangeEvent`, which then calls
   `batchedUpdates` (lines 85–105 of `ChangeEventPlugin.js`). In both
   cases an outermost `batchedUpdates` call ends after the write, and
   its `finishEventHandler` clears both variables through
   `restoreStateIfNeeded` (line 59 of `ReactDOMControlledComponent.js`).
   By `EL` the event starts with no `batchedUpdates` call on the
   stack, so `needsStateRestore` is `false` and nothing is flushed.
6. **Other handlers.** The listeners of `S` set bits of
   `state.loading` of the resource that `S` stores in the style map
   of the document. The handlers of `S` settle `_p`, and the handler
   of `L` clears the pending-load mark of `n`. A text search of
   `ReactFiberConfigDOM.js` at the pin finds reads of
   `state.loading`, `_p` and that mark only in `getResource`,
   `preloadStylesheet`, `acquireResource`, `mayResourceSuspendCommit`,
   `preloadResource`, `suspendResource` and
   `insertStylesheetIntoRoot`. The reconciler reaches these only for a
   `HostHoistable` fiber: the lines of `What render and commit read`,
   `preloadResourceAndSuspendIfNeeded` in that case
   (`Source packages/react-reconciler/src/ReactFiberCompleteWork.js:598@f732f2ad70f3`,
   line 1175), and the ready check of a suspended unit
   (`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2862@f732f2ad70f3`).
   `PB` has no such fiber. No code of `PB` or `Π` registers on `_p`,
   so its settlement queues no job. The host handling of a rejection
   of `_p` with no handler is in HE.

The proposed listener check uses the writes to `return_targetInst`,
`isInsideEventHandler`, `state.loading`, the mark, `_p` and the empty
queue as the candidate write set, with no reader in PB render or commit.

**`RJ` for `SRH`.** The proposed transfer replaces the B3 premise
about dispatcher calls with `RJ-H`. It would allow `noop`, `settle`,
`onResolution`, the `render` call of `f0` and the hint path as the
React code inside a client step. It would require React renders and
commits to run in jobs after `f0` returns.

**`EX` and L3 for `SRH`.** The hint path acts on no chunk (`RJ-H`
item 2). That supplies the proposed route for transferring `EX` and L3 from `SR` to `SRH`.

**Proposed claim for `SRH`.** The B5–B8 transfer to establish concerns `SRH` with `ΠS` and `≈S`, under
HD, HN, CD, HL, HE and SIR in addition to the premises of `SR`. Take an
input of `SRH`, `ΠS`, code of `PB` with `T`, and two schedules that
complete and satisfy `RS`. The proposed comparison requires equality of the two sampled host observations. *Explanation.* L1, Claims A and B, site delivery, `RJ` and `EX` for
`SRH` above, then B5, B6 and B7 as in the argument in B8. The hint
writes are outside the container (`RJ-H` item 3), so they are not in
the sample. The mutation tracking of the hint path changes no read of
a render or a commit. The later React listeners and handlers are
inert (`RL`), and HE covers the later host code.

The claim compares the container only. The head of the document and
the time of each hint dispatch relative to the rows can differ between
the two runs. The proposed dispatch correspondence requires `Hcert` for completed runs
(LLP 0143 B7 and B9). This LLP does not decide whether Q61 or INV-WIRE
includes host hint effects.

**Hint rows of LLPs 0143–0145 and 0147–0149.** LLP 0146 is the
publication block lemma. It is not a family with hint rows, so it is
not in this list. `RJ-H` uses only admission D, the hint codes and
the client path. The proposed check uses those same cases for the admitted hint rows
of these families under HD, HN and CD. B12 explains the candidate Q61
transfer for LLPs 0143–0144 through LLP 0143 B6 erasure. B13 explains
the corresponding candidate for LLPs 0145 and 0147–0149 using their
erasure arguments and the B12 outcome condition for `SU`.

**Exclusions.** Each names its first missing obligation.

- **Hints outside the admitted sites.** Calls after a later suspension
  of `g` (LLP 0144 B6) need their own word. A hint string that begins
  with `$` needs the open premise of LLP 0142 B9 for `RJ-H` item 2.
- **Other dispatchers and hosts.** `RJ` when HD, HN, CD, HL or HE
  fails: several copies of `react-dom`, a Fizz or other dispatcher in
  the realm, a tee with a reader context, a DOM call that throws or
  runs code, a container that is the head or an ancestor of it, a
  container that matches `Σ`, a second React root, a hint element
  that the host moves out of the document, or a resource, listener or
  observer that acts on the root.
- **Rejection, Rejecting X, abort, halt and EOF before `s:C`.** L1, as
  in B10. LLP 0155 B9 excludes them.
- **Several readers of `x`, arguments to `next`, outcome-dependent
  programs and `next()` calls in render.** L1: P2, P3 and P8 of
  LLP 0155 B1, and B10.
- **The development profile.** L2 and L3, as in B10.
- **Other renderers and reads.** L4–L6, as in B10.

### B12: Standalone roots of LLP 0126 and of LLPs 0143–0144

Prose-only. **Inputs `SU`.** An input of `SU` is `U = {sequence: g}`
of LLP 0126 B1: `g` is a fresh native async generator with a finite
list `v[1], …, v[n]` of successful yields, `n ≥ 0`, and one successful
return `r`, which can be `undefined`. Each outcome is in the LLP 0107
domain of LLP 0126 B1, with no Blob leaf. The body of `g` makes no
`react-dom` call and no Flight API call (LLP 0156 B1 item 3). Take the
producer, transport, demand and service premises of LLP 0126 B1–B4,
in the pinned production build, with the ledger premise of LLP 0156
B12 (bridge below). Let `s = 1` be the
stream ID, and `M = n`. The terminal ordinal is `n + 1`. The program
is `ΠS` of B11 with this `M`. `RS`, `PB` and `T` are those of B1 and
B2. LLP 0126 B1 asks for a client without `unstable_allowPartialStream`.

**Membership in `D`.** LLP 0156 B1 takes a generator that satisfies
LLP 0126 B1 for its field, and B10 of that LLP takes `k ≥ 1` such
fields. With `k = 1`, items 1, 2 and 5 of LLP 0156 B1 are the
freshness, fixed-outcome and profile conditions of LLP 0126 B1 for one
field, item 3 is in the definition of `SU`, and item 4 is `ΠS`. The ID
bound of LLP 0156 B3 with `k = 1` is `A = 1 + R + D`, the bound of
LLP 0126 B3. As in B11, the joint covered domain of LLP 0134 admits a
root with one generator field and no ordinary part. So, with the
premises of `M`, `U` is `M` of LLP 0156 B10 with `k = 1`. `MRF` of
LLP 0159 B19 admits zero new fields, so `U` is in `D`. The proposed transfer would
apply B8 to `U` under the premises of `D`.
The rest of this section is a second explanation of L1–L3 for `U`, from
LLP 0126 and the pinned client. It uses LLP 0156 only for the ledger
flag bridge and for the name of the sites in LLP 0160 B1 item 2, and
it does not use LLPs 0134, 0159 or 0161.

**Ledger flag bridge.** LLP 0126 B1 states a profile with Flight
ledgers off. The pinned build has the flag on (LLP 0148 B2). The
bridge of LLP 0148 B2 covers only LLPs 0142–0151. The bridge of
LLP 0156 B12 covers the mixed input `M`, with `k = 1` included, so it
covers `U` when `U` is `M` (above). `SU` takes the execution premise
of LLP 0156 B12, which LLP 0157 B1 item 6 and LLP 0158 B1 item 7 also
take: no model holds ledger data or a ledger total; no execution under
this request, in the sense of LLP 0156 B12, calls a function that
React `cache` wraps, a ledger API, a hint or another React or Flight
API, also from library code or from a callback that inherits the
async store; a call of a `cache` wrapped function by code of this
request in an execution that is not under this request is not
restricted (LLP 0156 B12); and, as in LLP 0112 B7, Node request
storage is supported, `run` and context capture are synchronous and
schedule no job, and no external async hook acts on the request or its
units. The lexical premise of LLP 0148 B2 is not part of it. The
carries to `SUH` and `SW` take that premise on its own. The proposed flag transfer uses invariant `J` to compare IDs, pending
units and queued rows between the pinned and ledger-off runs of `U`. The word has no row with the tag `K`, `Y`, `Q`, `Z` or
`F` and no model string `$y`, because only ledger work makes them
(LLP 0156 B12, Consequences). By the six call sites of B11, the EOF
ledger step of the client then finds `_ledgers` `null` and does
nothing.

**The word.** LLP 0126 B2 gives the regular word of `U`: the start
row `s:x`, the root model row, one block per yield and the return
block. The root row holds the by-value marker of `s`. A direct text
item is one row `s:T`, and a direct binary item is one length row at
`s`. A model item is its definitions and then one model row at `s`.
The return block is `s:C` with an empty payload for `r = undefined`,
or the return definitions, the outline model at `u` and `s:C` with the
by-value reference to `u`. The proposed transfer of LLP 0126 B3 would check this occurrence
sequence, with each row once and in order, across byte partitions
under complete stable FIFO delivery. The word has no hint row (LLP 0126 B3).

**Root acquisition and delivery.** The proposed transfer applies
Claim A of B11 to `U` with `v = {sequence: it}`. It uses these premises: the start row
is the first regular row, the root row follows it and holds the
marker of `s`, and the program holds only chunk 0 before the start
row. LLP 0126 B2 gives the order, and LLP 0126 B4 gives that the
start row installs the handle before the only lookup of `s`. A corresponding check would apply Claim B of B11 to `U`. No regular row other than the root row names
ID 0: each definition ID of LLP 0126 is distinct from 0, `s` and `u`
(LLP 0126 B4), and the payload of `s:C` names only `u`. So no parse
puts a reference on chunk 0.

**EOF.** The sweep of B11 runs. For `U` every entry of
`response._chunks` is traced:

- **Chunk 0 and chunk `s`.** As in B11. The row `s:C` precedes EOF
  under complete receipt (LLP 0126 B4).
- **Text and binary definitions.** `resolveText` and `resolveBuffer`
  make each one `INITIALIZED` at its row, with `reason` `null`
  (`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`,
  line 952). Each binary row reaches `resolveBuffer`, directly or
  through `resolveTypedArray` (line 5859 of the same file,
  `Source packages/react-client/src/ReactFlightClient.js:5484@f732f2ad70f3`,
  line 5511). No lookup precedes the row (LLP 0126 B4), so no
  definition is ever `PENDING`. The sweep leaves them.
- **The outline chunk `u`.** `resolveModel` makes it a recipe at its
  row
  (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`).
  Only the parse of the terminal cell looks it up, after `s:C`. That
  lookup initializes it in place
  (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`),
  and its parse reads only its own definitions, so it ends
  `INITIALIZED` with `reason` `null`, as chunk 0 in B11. A recipe and
  such a chunk are left by the sweep.

The proposed EOF check expects no change to the entries and only the
returning `error` call on the closed controller.

**Site delivery (L2 for the sites).** Items 1–3 explain the proposed
transfer of the LLP 0160 B3 site obligations to the handle of `U`. This step does not use the membership of `U` in `M`. With
the premises of `M`, LLP 0160 B1 item 2 also names this handle, but
the carry to `SUH` and B13 does not have those premises and uses only
items 1–3:

1. **Site law.** The controller is the one of LLP 0155 B2–B7. Those
   steps are client source facts about one controller and its reader
   (LLP 0156 B9). They need only the word of P1: the `n` item rows at
   `s` precede `s:C`, and no row at `s` follows it (LLP 0126 B2).
   A direct item row calls `enqueueValue`
   (`Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`),
   and a model item row calls `enqueueModel` through
   `resolveModelChunk`
   (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   An empty `C` becomes `"$undefined"` in `stopStream`
   (`Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`).
   So the call of ordinal `k` gets item `k` for `k ≤ n`, the terminal
   cell for `k = n + 1`, and for `k ≥ n + 2` a reserved extra or a
   fast-path chunk (LLP 0155 B5, LLP 0126 B4). P5 is the pair of
   array conditions of LLP 0126 B4.
2. **Settlement without wait.** A direct item cell is `INITIALIZED`
   in its fill. A model item cell reads only its own definitions,
   which are `INITIALIZED` before its row (LLP 0126 B4, LLP 0107 B2).
   The terminal cell reads nothing for `r = undefined`. Otherwise it
   reads `u`, which reads only its own definitions, all before `s:C`
   (LLP 0126 B4). A reserved extra and a fast-path chunk read nothing
   (LLP 0155 B4–B6). There is no Blob, so no cell is deferred.
3. **No halt and no error path.** The admitted runs are successful
   (LLP 0126 B1).

The proposed site correspondence requires S1–S3 of LLP 0141 B8 at each site. The proposed delivery check requires one call
per resolve registration with its result object, in the eager or late
grant case (LLP 0160 B3–B4). The premises are
NS, SV, IN and H1–H3 of LLP 0160 B1, and P1–P5 of LLP 0155 B1 read for
this handle as above. The list of SV in LLP 0160 B1 names no LLP 0126
service, so `SU` reads SV as the service premises of LLP 0126 B3
(write, drain and resume, and end) and B4 (initialization, settlement
and observation), with LLP 0141 B11 for the writer and initialization
service S3 of the cells. The proposed SV check would require dispatch of each item row and
`s:C`.

**L1: proposed completed comparison for `ΠS` alone.** Take two completed
schedules of one input of `SU` under `ΠS`, with any byte partition,
flush cut, interleaving of rows with calls and `then` calls, and EOF
after complete receipt. `≈S` is the proposed comparison, using these observations from B11:

- **Root.** Claim A gives the same own field `sequence`, which is the
  handle. Its identity is outside `≈S`.
- **Calls through `n + 1`.** LLP 0126 B4 gives one fixed value per
  demanded owner, the authored projection. A direct text item gives
  `{done: false, value: t}` with its string. A direct binary item
  gives a new view with the bytes of its window (LLP 0097, R-082). A
  model item gives `{done: false, value: oi}`, with `oi` the decoded
  tree of `v[i]`. The terminal is done with `undefined` for
  `r = undefined`, and done with the decoded `r` otherwise.
- **Surplus calls.** Done with `undefined` (LLP 0126 B4,
  LLP 0155 B5). The wrapper shape is outside `≈S`.
- **The calls.** The counts of `ΠS` are fixed before the schedule,
  so both runs make the same calls in the same order.

Completion is a premise, as in B11. No model result is a premise:
LLP 0126 has no model.

**Callbacks and completed outcomes.** L1 and L2 are separate obligations.
L1 compares the settled value of each site across the two runs. It
uses no callback order and no grant kind. L2 counts the calls of each
registration in one run, and their argument. It uses no comparison
across runs. The grant kind of a site and the order of the callbacks
can differ between the two runs (LLP 0160 B4, B7 and B9). B8 compares
only the final sample, so it needs neither.

**`RJ` for `SU`.** The word has no hint row. So the argument of `RJ` in
B3 provides the candidate cases here, as for `SR` in B11.

**`EX` for `SU`.** The proposed transfer of `EX` from B3 uses these
parse forms:

- The root completes in its first parse, with no wait (Claim A).
  React never registers on it.
- A cell has the fill form or the late form (L1 and L4 of LLP 0160 B2,
  LLP 0160 B4). By item 2 of the site delivery above, its parse reads
  only `INITIALIZED` definitions or `u`, and these stay so. Only the
  terminal cell reads `u`, and React never registers on `u`: `u` is
  not named by `$@` and is not in `C`.

The proposed parse correspondence compares the rows and settled chunks
read after receipt and requires the same value at each parse boundary. The comparison would allow React to change the parse step and require
it to make no call.

**L3 for `SU`.** The proposed B4 transfer covers chunk 0 and the admitted
chunks of this input. The proposed check expects each parse to find named chunks
`INITIALIZED` or initialize `u` at once, leaving no new reference. It
would require each decoded slot to be written before its chunk status
is set, in the parse that creates the object. `WS` stays a premise for
client writes that the cited arguments do not trace.

**Proposed claim for `SU`.** The B5–B8 transfer to establish concerns `SU` with `ΠS` and `≈S`. The reads
of B5 are the declared reads only. `PB` reads a binary leaf or another
LLP 0107 leaf only by those reads. They include the typed-array reads
of B36, under SG, `TS` and `LE` (B36, carries), the reads of B37,
under SG, IN and `TS` (B37, carries), and the reads of B38 and B39,
under the premises of B36 and B37 (B38 and B39, carries). Take an
input of `SU`, `ΠS`, code of `PB` with `T`, and two schedules that
complete and satisfy `RS`. The proposed comparison requires equality of the two sampled host observations. *Explanation.* L1, Claims A and B, site delivery, `RJ` and `EX` for
`SU`, then B5, B6 and B7 as in the argument in B8.

**Inputs with hints of LLPs 0143–0144 (`SUH`).** Let `SUH` be the
inputs `R = {h: E, sequence: g}` of LLP 0143 B1 and of LLP 0144 B1,
with their admitted hint calls: the calls of `S` at `h`, and for
LLP 0144 the calls of `g` before its first suspension. Admission D of
LLP 0142 B1 holds, so no hint string begins with `$`. The yields are
text and the return is `undefined`. Take the family premises of
LLP 0143 B1 and its Boundary contract, with those of LLP 0144 for its
inputs, the ledger premise of LLP 0148 B2, P1–P5 of LLP 0155 B1 read
for the handle as for `SU`, NS, SV read as for `SU`, IN and H1–H3 of
LLP 0160 B1, the program `ΠS` with `M = n`, the host premises HD,
HN, CD, HL and HE of B11, and SIR of B21 for the run of `R`. The
client is made without
`unstable_allowPartialStream`: LLP 0143 B1 takes the resource profile
of LLP 0126 B1, which excludes the partial-stream option.

The steps of the carry are these:

1. **Base input.** The base input `R0 = {h: null, sequence: g0}`
   has the generator `g0` of LLP 0144 B1, which is `g` for LLP 0143.
   LLP 0143 B2 shows that the run of `R0` has the regular word of the
   run of `R1 = {sequence: g0}`, with one more first member `"h":null`
   in the root row. `R1` satisfies the definition of `SU`, except for
   its ledger premise: `g0` has text yields, the return `undefined`
   and no `react-dom` or Flight API call (LLP 0143 B1), and its ledger
   premise is that of LLP 0148 B2 (step 2), not that of LLP 0156 B12.
   So this carry does not claim that `R0` or `R1` is in `M` or in `D`,
   and it does not use the membership step or the ledger bridge of
   `SU`. Claim A, with `h` equal to `null` as in B11, Claim B, the
   word, the EOF sweep, items 1–3 of the site delivery, L1, `RJ`, `EX`
   and L3 above for `SU` read only the regular word, the client and
   the premises of this paragraph. These correspondences are the proposed obligations for `R0`. With the
   ledger premise of LLP 0156 B12 in addition, `R0` and `R1` are `M`
   with `k = 1`, as in B11, and so in `D`.
2. **Ledger flag.** LLP 0148 B2 bridges LLPs 0142–0151, and so
   LLPs 0143–0144, with no authored ledger use. A hint row has the
   tag `H`. By admission D it reaches no model string `$y`. So the
   EOF ledger step does nothing for `R`.
3. **Reduction to LLP 0143.** For an input of LLP 0144, the proposed transfer in LLP 0144 B4 compares each step after the
   root render with a step of `R' = {h: E', sequence: g0}`, an input of LLP 0143.
   The client sees only the word. So the rest of the carry is for an
   input of LLP 0143.
4. **The dispatcher premise.** The client part of the Boundary
   contract of LLP 0143 asks that each dispatcher method returns
   normally, does not throw and runs no code of the response. The proposed `RJ-H`
   conditions of B11 items 2 and 4 would supply this for the React DOM
   dispatcher under HD and HN.
5. **The consumer premise.** LLP 0143 B6 and B9 need a fixed consumer
   that does not depend on host hint effects. Here the consumer is
   `ΠS` with React. The counts of `ΠS` are fixed. The proposed check would require hint
   writes to leave the reads of renders and commits of `PB` unchanged (`What render and commit read` and `Mutation
   tracking` in B11), and `PB` reads no document (B2 item 3). The listener cases of `RL` and the host premise HE motivate checking
   that later tasks neither change client state nor invoke program or
   client code, leaving each consumer step unchanged.
6. **Erasure.** LLP 0143 B6 with its re-split, and LLP 0144 B5 for
   LLP 0144, supply the cases for the proposed comparison after each slice. It
   would require the run of `R` and the re-split to agree on chunk
   table, chunk and slot state and each listener or settlement in
   order. The re-split is a partition of the word of `R0`, and the
   consumer steps between slices are the same. No writable is claimed
   to produce that partition (LLP 0143 B6). The proposed client transfer would use the `SU` cases for the
   `R0` partition under `ΠS` with the same React steps (LLP 0126 B3).
   It would compare the root, sites, outcomes and callback calls in
   `R` and that client run. The preserved state needs the same bytes for
   each regular row in both runs. Under SIR each regular completion in
   the run of `R` reads the bytes of its row of the word of `R0`, and
   the slices of the re-split are fresh arrays that no code writes,
   detaches or transfers (B21). So both runs read the same bytes for
   each row.
7. **Timing.** Steps 5 and 6 need an order relation only, not a time
   relation. Each consumer step and each React job of the run of `R`
   falls between the same two slices of the re-split. Inside a slice
   the regular completions and the listener calls that they cause
   keep their order. The time of a hint dispatch and of the later host
   code is free (`RJ-H` items 1 and 2, `RL` and HE). A React job whose
   time depends on the clock, for example a Scheduler deadline or a
   retry timer, is in the schedules that B8 quantifies over: B8 takes
   any job order and any React renders, retries, reveals and commits.
   The proposed correspondence would pair the React steps of `R` at its
   slice boundaries with one schedule of the client re-split.

The proposed transfer uses L1–L3, Claims A and B, site delivery and `EX` from `R0`
for `R`. The hint rows touch no chunk (`RJ-H` item 2), so they add
no slot write and no step of a parse. `RJ` for `SUH` is `RJ` of B3
with `RJ-H` for the hint rows, as for `SRH` in B11.

**Proposed claim for `SUH`.** The B5–B8 transfer to establish concerns `SUH` with `ΠS` and `≈S`, for
the container only, under HD, HN, CD, HL, HE and SIR in addition to the
premises above. Take an input of `SUH`, `ΠS`, code of `PB` with `T`,
and two schedules that complete and satisfy `RS`. The proposed comparison requires equality of the sampled host observations. *Explanation.* Steps 1–7, then L1,
Claims A and B, site delivery, `RJ` and `EX` as above, and B5, B6 and
B7 as in the argument in B8. The hint writes are outside the container
(`RJ-H` item 3), the mutation tracking of the hint path changes no
read of a render or a commit, the later React listeners are inert
(`RL`), and HE covers the later host code.

As for `SRH`, the claim compares the container only. The head and the
time of each hint dispatch can differ between runs. The proposed dispatch correspondence requires `Hcert` for completed runs (LLP 0143 B7, LLP 0144 B5). This LLP
does not decide whether Q61 or INV-WIRE includes host hint effects.

**Remaining obligations.** Each names its first missing obligation in
the order of B9.

- **`SU` and `SUH`.** [LLP 0254](0254-flight-demand-render.explainer.md)
  checks the two LLP 0126 B12 words and three hint-site profiles with
  the bounded positional renderer. The preceding prose outlines the
  general L1–L3 obligation. The proposed L4–L6 transfer for `PB`
  uses B5–B7 under `T`, `WS`, `RS`, `RW` and `EL`.
  Other reads and renderers need L4, L5 or L6, as in B10.
- **LLPs 0145 and 0147–0149.** B13.
- **Other standalone roots of LLP 0126.** A root with other fields, a
  Blob leaf outside `SB` of B14, a shared or first-seen identity, a rejection,
  several readers, arguments to `next` or an outcome-dependent
  program: L1, as in B10 and the exclusions of B11.
- **LLP 0130 roots.** B15, for the successful roots under `ΠX`.
- **Hints after a later suspension and `$` keys.** As in the
  exclusions of B11.

### B13: Standalone roots of LLPs 0145 and 0147–0149

Prose-only. **Families.** Let `F` be one of the families of
LLP 0145 B1, LLP 0147 B1, LLP 0148 B1 or LLP 0149 B1. Each one uses
the family of LLP 0144 B1, with the text yields `t[1], …, t[n]`, the
hint site at field `h` and the hint calls `d1..dk` of `g` before its
first suspension. Each one changes only the return. The return is a
fixed `r` that is not `undefined`:

- a value of Rscalar (LLP 0145);
- a short fresh plain record with values in Rscalar (LLP 0147);
- a string of Rlong (LLP 0148);
- such a record with `p ≥ 1` values in Rlong (LLP 0149).

Let `g0` be `g` without `d1..dk` (LLP 0144 B1). Let `s = 1`, `M = n`
and `u = 2`, the writer ID. The program is `ΠS` of B11 with this `M`.
`RS`, `PB` and `T` are those of B1 and B2.

**Inputs.** `SW` is the set of hint-free roots
`R0 = {h: null, sequence: g0}` and `R1 = {sequence: g0}` of the B1 of
`F`. `SWH` is the set of inputs `R = {h: E, sequence: g}` of the B1
of `F`, with the admitted hint calls of LLP 0144 B1 and admission D
of LLP 0142 B1. The premises are these:

- the producer, transport, client and realm premises of `F` and of
  its Boundary contract;
- the ledger premise of LLP 0148 B2: no ledger API call, no model with
  ledger data or a ledger total, and no code that uses the unit cache
  hooks;
- P1–P5 of LLP 0155 B1 read for the handle as in B12, and NS, SV, IN
  and H1–H3 of LLP 0160 B1, with SV read as the service premises of
  LLP 0126 B4 and LLP 0141 B11 for the yields and the done cell
  (LLP 0145 B7, LLP 0147 B7, LLP 0148 B9, LLP 0149 B8) and the flush
  service under the premises of LLP 0135 (LLP 0145 B5, which
  LLP 0147 B5 keeps, LLP 0148 B8 and LLP 0149 B7);
- a client made without `unstable_allowPartialStream`: `F` takes the
  family of LLP 0144 B1, and so the resource profile of LLP 0126 B1
  through LLP 0143 B1, which excludes the partial-stream option. The
  EOF sweep of step 6 is traced only for such a client (B11);
- for `SWH`, also HD, HN, CD, HL and HE of B11, and SIR of B21 for
  the run of `R`.

**The return block.** In each family the done reaction pushes one
publication block of LLP 0146. The block is the last block of the
regular word (LLP 0146 B7):

| `F` | Definitions | Writer row | Owner | Derivation |
| --- | --- | --- | --- | --- |
| LLP 0145 | none | `2:` and the JSON of `r` | `1:C"$2"` | LLP 0145 B3 |
| LLP 0147 | none | `2:{…}` with scalar members | `1:C"$2"` | LLP 0147 B3 and B5 |
| LLP 0148 | the pair `3:T<len>,` | `2:"$3"` | `1:C"$2"` | LLP 0148 B4 and B5 |
| LLP 0149 | the pairs at IDs `3, …, p + 2` | `2:{…}` with members `"$" + tj` | `1:C"$2"` | LLP 0149 B3 and B5 |

**The hint-free roots `SW`.** The steps are these:

1. **Base in `SU`.** `g0` is a fresh native async generator with text
   yields and one successful return. Its body makes no `react-dom`
   call and no Flight API call (LLP 0144 B1). LLP 0145 B2,
   LLP 0147 B2, LLP 0148 B3 and LLP 0149 B2 show that LLP 0126
   certifies `R1`, with `R = 1` and `D` equal to 0, 0, 1 and `p`.
   There is no Blob leaf. So `R1` satisfies the definition of `SU`,
   except that its ledger premise is that of LLP 0148 B2 (step 3).
2. **`R0`.** The composition with field `h` of LLP 0145 B2,
   LLP 0147 B2, LLP 0148 B3 and LLP 0149 B2 gives the same IDs and the
   same regular rows in the runs of `R0` and `R1`. The only difference
   is the first member `"h":null` of the root row. The client revives
   `null` and reads no chunk (LLP 0143 B2). The proposed transfer applies Claim A with `h` equal to `null`,
   as in B11, and uses the remaining B12 cases to compare the regular
   word and client states for `R0`.
3. **Ledger flag.** B12 uses the bridge of LLP 0156 B12 for three
   facts only: the pinned run has the IDs, pending units and rows of
   the ledger-off run; no row has the tag `K`, `Y`, `Q`, `Z` or `F`
   and no model string is `$y`; and so the EOF ledger step finds
   `_ledgers` `null`. LLP 0148 B2 gives the same three facts for
   LLPs 0142–0151 under its premise. By item 9 of LLP 0148 B2, the
   rows of `F` have the tags `x`, `T` and `C`, or are untagged, and
   each model string with a leading `$` is `$1`, `$2` or `$3`, or, for
   LLP 0149, `$` followed by the hex ID of a text definition. `y` is
   not a hex digit. So no row of `F` reaches one of the six call sites
   of `getResponseLedgers` (B11), and the EOF ledger step does nothing.
4. **Source delivery.** Claims A and B and the site delivery of B12
   read the start row, the root row, the item rows and `s:C`. These
   rows are as in B12. `s:C` has the payload `"$2"`, so the terminal
   cell is the done cell of `F`. B12 reads the facts that the argument of
   LLP 0160 B3 uses for the handle directly. The proposed delivery check requires one call with the result
   object per resolve registration on a site (LLP 0160 B3–B4). This step does not claim that the handle
   is in the domain of LLP 0160 B1 under the ledger premise of
   LLP 0148 B2 alone. With the ledger premise of LLP 0156 B12 in
   addition, `R0` and `R1` are `M` with `k = 1`, as in B11 and B12,
   so they are in `D` and in that domain.
5. **Writer readiness.** The proposed transfer of LLP 0146 B5 would require the
   client to complete definitions, the writer row and then `s:C` in
   that order across byte partitions. `resolveText` creates each text definition
   `INITIALIZED` with `reason` `null` at its row (LLP 0148 B7,
   LLP 0149 B4). Chunk `u` is new and has no listener at its row. At
   the read of the done cell it is resolved or initialized. Its
   initialization reads only initialized definitions and creates no
   handler (LLP 0145 B4, LLP 0147 B4, LLP 0148 B7, LLP 0149 B4). The proposed service check would use these cases to establish S3
   of LLP 0141 for the done cell.
6. **EOF.** Step 5 gives the facts that the EOF bullets of B12 read
   for the outline chunk `u` and for the text definitions. The proposed EOF check expects the sweep to change no entry and a
   first done-cell read after EOF to find chunk `u` (LLP 0145 B4).
7. **Authored outcomes.** The proposed L1 comparison of B12 uses the terminal of `F`:
   done with `r` for LLPs 0145 and 0148 (LLP 0145 B4, LLP 0148 B7),
   and done with a new record `o` that is the observation of `r` for
   LLPs 0147 and 0149 (LLP 0147 B4, LLP 0149 B4). Only ordinal `n + 1`
   refers to ID 2. A surplus call gets done with `undefined`
   (LLP 0145 B4). The record `o` has the own fields of `r` in creation
   order and the prototype `Object.prototype`, which gives the candidate record observation for the proposed B5
   check, using LLP 0147 B4 and LLP 0149 B4.
   Completion is a premise, as in B12.
8. **`RJ`, `EX` and L3.** The word of `R0` or `R1` has no hint row,
   so `RJ` is as in B12. The parse forms of `EX` are those of B12:
   only the terminal cell reads `u`, and `u` reads only its text
   definitions, if any. React never registers on `u` or on a text
   definition, because no `$@` names them and they are not in `C`.
   No parse makes a reference (step 5), so L3 is as in B12.

**Proposed claim for `SW`.** The B5–B8 transfer to establish concerns `SW` with `ΠS` and `≈S`. Take an
input of `SW`, `ΠS`, code of `PB` with `T`, and two schedules that
complete and satisfy `RS`. The proposed comparison requires equality of the two sampled host observations. *Explanation.* Steps 1–8, then B5, B6 and B7 as in the argument of
B8.

**Slice transfer (`ST`).** Take a completed run of an input `R` of
`SWH` and the re-split of its accepted bytes that the erasure of `F`
gives:

- LLP 0145 B6 for LLP 0145;
- LLP 0147 B6 for LLP 0147, through LLP 0145 B6 and LLP 0146 B6;
- LLP 0148 B8 and LLP 0149 B7, through LLP 0146 B6.

The proposed slice transfer uses items 1–4 of LLP 0143 B6 for `F`. It requires a successor to the last empty text row: the writer row for LLPs 0145 and 0147 or the first definition pair for LLPs 0148 and 0149. General successor correspondence remains open. Its first byte is never its last byte. The
re-split is a partition of `W0`. Matching regular-row completions in order within each slice is part of the proposed correspondence.

*Proposed slice comparison.* Pair consumer and React steps between
slices in the run of `R` and the client re-split. The comparison
would check equal chunk tables, chunk and slot states and identical
ordered listener calls and settlements after each slice.

*Explanation.* By induction over the slices. Inside a slice the client
changes no chunk table entry, chunk, slot or listener list except when
a row completes. A
regular row acts on the state that it finds, by its ID, tag and
bytes. Under SIR a regular completion in the run of `R` reads the
bytes of its row of `W0`, and a slice of the re-split is a fresh
array that no code writes, detaches or transfers (B21). The proposed step would pair regular rows with the same bytes. The listener calls that it causes run in that completion. Item
4 gives the same regular rows in the same order. A hint row reads,
writes and registers on no chunk, and it calls neither the client nor
the program (`RJ-H` item 2). So a hint row between two regular
completions changes nothing that the next regular row reads. The
parser row state can differ between slices (LLP 0143 B6). Only the
parse of the next bytes reads it, and item 4 already covers that
parse.

The proposed `ST` check would instantiate "Preserved observations"
of LLP 0143 B6 for `F` using items 1–4 and `RJ-H`.

**Inputs with hints `SWH`.** The steps are those of `SUH` in B12,
with these changes:

1. **Base input.** `R0` with steps 1–8 for `SW`.
2. **Ledger flag.** Step 3 for `SW`. A hint row has the tag `H`. By
   admission D, a hint row reaches no model string `$y`.
3. **Generator calls.** LLP 0144 B4 reads only the root render and
   the steps of `g` up to its first suspension. The proposed transfer would reuse those cases with the return of
   `F`. The erasure arguments of `F` cite it for the counters
   (LLP 0145 B6 item 1, LLP 0148 B8, LLP 0149 B7, and LLP 0147 B6
   through LLP 0145 B6). The proposed erasure would compare `R` with the calls `d1..dk`.
4. **The dispatcher premise.** The client part of the Boundary
   contract of `F` is that of LLP 0143, directly or through LLP 0145
   or LLP 0147. Its proposed discharge uses `RJ-H` items 2 and 4 under
   HD and HN, as in step 4 of `SUH`.
5. **The consumer premise.** As in step 5 of `SUH`. The return adds
   no demand: the client reads chunk `u` and the text definitions only
   in the initialization of the done cell (LLP 0145 B7, LLP 0147 B7,
   LLP 0148 B9, LLP 0149 B8).
6. **Erasure.** `ST` with the erasure of `F`. The re-split is a
   partition of `W0` of `R0`. Steps 1–8 for `SW` are client arguments for
   every byte partition of that word: LLP 0126 B3 for the word of
   `R1`, the composition of step 2 for the root row of `R0`, and
   LLP 0146 B5 for the return block. The proposed transfer uses these arguments for the client run of the re-split under `ΠS` with the same React steps. It would match the root, sites, outcomes, callback calls and EOF sweep of that client run with those of `R`. The hint rows add no entry to the
   chunk table (`RJ-H` item 2), so the sweep finds the same table.
7. **Timing.** As step 7 of `SUH`.

The proposed transfer from `R0` to `R` requires L1–L3, Claims A and B, site delivery, writer readiness and `EX`. Its proposed `RJ` argument uses B3 with `RJ-H` for hint rows.

**Proposed claim for `SWH`.** The B5–B8 transfer to establish concerns `SWH` with `ΠS` and `≈S`, for the
container only, under HD, HN, CD, HL, HE and SIR in addition to the
premises above. Take an input of `SWH`, `ΠS`, code of `PB` with `T`,
and two schedules that complete and satisfy `RS`. The proposed comparison requires equality of the sampled host observations. *Explanation.* Steps 1–7 for `SWH`,
then the claim for `SW`, and B5, B6 and B7 as in the argument in B8. The
hint writes are outside the container (`RJ-H` item 3), the mutation
tracking of the hint path changes no read of a render or a commit,
the later React listeners are inert (`RL`), and HE covers the later
host code.

As for `SUH`, the claim compares the container only. The head and the
time of each hint dispatch can differ between runs. The proposed dispatch correspondence requires `Hcert` for completed runs (LLP 0145 B7, LLP 0147 B7,
LLP 0148 B9, LLP 0149 B8). Host write results, slice boundaries and
the parser row state between slices are not preserved (LLP 0143 B6,
LLP 0146 B6).

**What B13 does not use.** No model result is a premise: not
LLP 0143 B8, the re-split model of LLP 0143 B6, the models of
LLPs 0145 and 0146, or the profiles of LLP 0148 B10 and LLP 0149 B9.
The cut reachability of LLP 0148 B6 and LLP 0149 B6 is not used, and
the proposed transfer concerns all cuts admitted by those premises. B13 does not use LLPs 0134, 0159 or
0161.

**Remaining obligations.** Each names its first missing obligation in
the order of B9.

- **`SW` and `SWH`.** LLP 0149 B14 checks the exact three long-field
  profiles at the complete-row boundary, and
  [LLP 0269](0269-flight-text-yield-return-render.explainer.md) checks
  three direct-text and four record-yield return profiles with their
  own capture policies. The preceding prose outlines the general
  L1–L3 obligation. The proposed L4–L6 transfer for `PB` uses
  B5–B7 under `T`, `WS`, `RS`, `RW` and `EL`.
  Other reads and renderers need L4, L5 or L6, as in B10.
- **Returns outside these families.** The open branches of LLP 0145
  B8, LLP 0147 B8, LLP 0148 B11 and LLP 0149 B10: L1.
- **Hints after a later suspension and `$` keys.** As in the
  exclusions of B11.
- **The development profile.** L2 and L3, as in B10.

### B14: Standalone Blob roots of LLPs 0127–0128

Prose-only. **Inputs `SB`.** An input of `SB` is `U = {sequence: g}`
of LLP 0128 B1. `g` is the generator of LLP 0126 B1, and its yielded
model trees can hold any finite number of fresh unshared native Blob
leaves, also a Blob as a whole yield. Its return is an ordinary return
of LLP 0126, or the return of LLP 0127 B1 with exactly one Blob leaf,
also a Blob as the whole return. The bytes, the normalized type and
the position of each Blob are fixed before the schedule. Take the
premises of LLP 0127 B1–B5 and LLP 0128 B1–B5, and add these
premises. LLPs 0127 and 0128 do not state them:

1. **G, generator code.** The body of `g` makes no `react-dom` call,
   no hint and no Flight API call (LLP 0156 B1 item 3).
2. **BB, benign public Blobs.** Item 3 of LLP 0158 B1: each leaf is
   made by the realm's own `Blob` constructor, it is not a `File` or
   an instance of a subclass, it has no own property, and the `Blob`
   prototype and the stream built-ins are unmodified.
3. **HR, host reads.** Item 5 of LLP 0158 B1 in full. LLP 0127 B1 and
   LLP 0128 B1 give the reader list, the stable windows, the disjoint
   view identities and the client construction. Item 5 adds that host
   read code runs no authored code, calls no React API and does not
   enter Flight synchronously.
4. **BD, bounds.** Item 6 of LLP 0158 B1: the ID bound of LLP 0158 B5
   and the length bounds of LLP 0128 B3.
5. **LG, ledger.** Item 7 of LLP 0158 B1: the execution premise of
   LLP 0156 B12, as B12 states it for `SU`. Host read code is not
   authored code of the request and adds no execution under this
   request.
6. **Client and delivery.** The pinned production client, made
   without `unstable_allowPartialStream` (LLP 0126 B1, A2 of LLP 0161
   B1). P1–P5 of LLP 0155 B1, read for the handle as in B12: P1 is the
   pinned client with the producer, transport and service premises of
   LLPs 0127–0128, P2 and P3 hold for `ΠS` (B11), P4 is A6 of
   LLP 0161 B1, and P5 is the two array conditions of LLP 0126 B4.
   NS, SV, IN and H1–H3 of LLP 0160 B1, with SV the service of
   LLP 0158 B8, read per handle and per read by its B12 item 6.
   A1–A7 of LLP 0161 B1.

The program is `ΠS` of B11 with `s = 1` and `M = n`. `RS`, `PB` and
`T` are those of B1 and B2. LLPs 0127 and 0128 state the ledger-off
profile of LLP 0126 B1. So LG is a new premise, not a consequence of
those LLPs.

**Membership in `D`.** `U` is a single-shot `MB1` of LLP 0158 B12.
Each condition is checked here:

- **One field.** The root has exactly one own field, `sequence`, and
  no ordinary part (LLP 0126 B1). The key satisfies the key
  restrictions of LLP 0107, as for `SU` in B12.
- **Single-shot field of LLP 0156 B1.** `g` satisfies LLP 0126 B1 for
  its field, apart from its Blob leaves, which item 2 of LLP 0158 B1
  admits. Item 1 of LLP 0156 B1 follows from the fresh distinct
  identities of LLP 0126 B1 and from LLP 0128 B1, by which no Blob or
  authored identity occurs twice. With `k = 1` its clauses across
  fields are vacuous. Item 2 is the fixed outcomes of LLP 0126 B1 and
  the fixed Blobs of LLP 0128 B1. Item 3 is G. Item 4 is `ΠS`: one
  reader with a fixed count of no-argument calls. Item 5 is the
  profile of LLP 0126 B1 with LG, the bound BD and the two storage
  premises of LLP 0110 that LLP 0128 B1 keeps.
- **Items 2–7 of LLP 0158 B1.** Item 2: LLP 0128 B1 admits any finite
  number of Blob leaves in yields, and LLP 0127 B1 at most one in the
  return. Item 3 is BB. Item 4: no Blob occurs twice (LLP 0128 B1),
  and no outcome holds the generator or another handle (LLP 0126 B1).
  With one field and no ordinary part, a Blob is reachable from `R`
  only through its own outcome. Item 5 is HR, item 6 is BD and item 7
  is LG.
- **Items 1–2 of LLP 0157 B1.** LLP 0158 B1 item 1 replaces item 2
  (at least one `X`, beside another field), and LLP 0158 B12 replaces
  that item by the one-field rule above. Item 1 holds for the field:
  it is a single-shot field of LLP 0156 B1, and its Blob leaves are
  the one exception, which item 2 of LLP 0158 B1 admits. LLP 0158
  leaves this mapping implicit.
- **Premises of `M` and `MX`.** LLP 0158 B1 takes `MX` of LLP 0157 B1
  with its premises, and `MX` takes `M` of LLP 0156 B10. With `k = 1`
  and no ordinary part, items 1 and 3 of LLP 0156 B10 hold with no
  Promise, Date or ordinary object, and item 2 is the bound BD. Items
  3 and 4 of LLP 0157 B1 are items 1–3 of LLP 0156 B1 for a single-shot
  field, item 5 keeps its one reader, and item 6 is LG. LLP 0158 B12
  item 4 states that `MB1` without Blob leaves is `M` with `k = 1`
  and an empty ordinary part.

The proposed transfer in LLP 0158 B12 would check B2–B9 of LLP 0158
for `U` in the pinned build.
LLP 0159 B1 names `MB1` as a base input, and `MRF` of LLP 0159 B19
admits zero new fields. So `U` is in `D`. `ΠS` is `Π` of B1 for one
single-shot field (B11). The open B8 obligation for `SB` with `ΠS` uses the premises of
`D`, those of LLPs 0127–0128 and items 1–6 above.

The rest of this section names the steps of B3–B7 that are specific
to Blob leaves, so that the claim can be checked for `SB`. It uses
LLPs 0156, 0158, 0159, 0160 and 0161 through `D`. It is not a second
argument that avoids them, as B11 and B12 are.

**Flag bridge.** LLP 0158 B9 adds the Blob steps to the bridge of
LLP 0156 B12: the creator read of a new Blob task writes only the
creator field of its unit, the host calls make no `cache`, ledger or
hint call (HR), the read steps read no unit, and the retry of a Blob
task runs in the frame of its unit with only its own-root hit, which
makes no call of `recordUnitReference`. The outline retry of a Blob
that is the whole return hits the Blob at its root in the same way.
Completion returns at the first two tests of `completeLedgerWork`.
LLP 0158 B12 item 7 carries these steps to `MB1`: the alias arms run
only in the ordinary part, which is empty. The proposed invariant transfer from LLP 0156 B12 would compare
IDs, pending units and rows in the pinned and ledger-off runs, using
LLPs 0127–0128 for the candidate ledger-off behavior. The client
rows are model rows, `o` pairs and `T` pairs, and `$B` takes its own
case, so no row has a ledger tag and no model string is `$y`
(LLP 0158 B9 item 6). By the six call sites of B11, `_ledgers` stays
`null` and the EOF ledger step does nothing.

**The word and the root.** LLP 0127 B2 and LLP 0128 B2 give the start
row, the root row, the yield blocks in order and the return block
that ends in `C`. Each Blob input block is the optional type
definition, the part definitions in reader order and the model at
`b`. It follows the skeleton block that started its reader. The root
row holds only the marker of `s`, because Blob leaves are only in
outcomes. Each Blob ID, part ID and type ID is a fresh ID other than
0 (LLP 0127 B3, LLP 0128 B3 and B4). Claims A and B of B11 are proposed for `U`, as in B12. The
check would require the root to complete in its first parse and
`f0` to receive one call with `v`.

**Delivery per handle, with deferred grants.** LLP 0160 B1 item 4
takes the handle of `MB1` with its Blob leaves. The proposed delivery transfer from LLP 0160 B3 would require one
call with the site result per resolve registration. LLP 0160 B4
supplies these candidate grant cases:

- **Eager or late.** As for `SU` when every Blob row of the cell
  precedes its parse. Then the parse makes each Blob at once
  (`Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`)
  and adds no dependency (LLP 0158 B6 case 1).
- **Deferred.** The parse of the cell, in the fill or at the first
  `then`, finds the model at some `b` missing. `$B` calls
  `getOutlinedModel` with `createBlob`
  (`Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`),
  and `waitForReference` adds one dependency to the handler of the
  parse
  (`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).
  The result object is made in that parse. The row at each missing `b`
  makes the Blob, writes its position and removes one dependency
  (`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
  The row that removes the last one initializes the cell and
  dispatches its resolve array
  (`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
  The proposed check would require each deferred grant at that row
  dispatch and at a controller step boundary, after all Blob writes.
  For the return, the release goes through the outline `u` and the
  reference of the terminal cell, and the grant is after the latch
  (LLP 0158 B6, deferred return). For the one reader of `U`, the proposed check uses the closed
  condition of LLP 0157 B4 (LLP 0158 B6).

A surplus cell holds no Blob (LLP 0158 B7) and is never deferred
(LLP 0160 B4). `ΠS` makes all its calls in `f0`, and React makes no
call (`RJ`), so no call of the program or of React runs in a deferred
listener.

**`RJ` for `SB`.** The word has no hint row: LLP 0126 B1 excludes
externally invoked hints, and G excludes hint calls in `g`. The proposed `RJ` transfer uses the no-hint case of B3. A deferred grant runs in the dispatch of a
row at `b`. That step calls `createBlob`, which calls the client
realm's `Blob` constructor, and A3 of LLP 0161 B1 keeps it unmodified,
so it runs no code of the program or of React. Then it calls the
entries of the resolve array of the cell. Chunk 0 is never deferred
(Claim A), so `f0` is not among them, and the React entries are
`noop`, `onResolution` and `settle` (B3 items 2–4).

**`EX` for `SB`.** The proposed `EX` transfer from B3 uses the
parse forms of LLP 0158 B6: a cell is parsed in the fill or at a
later `then`, and the row at each `b` comes before or after that
parse. In each form the Blob position gets the Blob of its own `b`,
made once from its type and parts (LLP 0158 B7, HR): in the parse
when the row at `b` came first, and by the reference otherwise. React
registers only on the cells in `C`. It never registers on chunk 0, on
`u`, on a chunk at `b` or on a definition, because no `$@` names them
and they are not in `C`. A React `then` that first reaches a recipe
cell parses it in a React job, at a step boundary of every controller
(`RJ`). That is the late form of LLP 0160 B4, deferred when a row at
some `b` is missing. The proposed comparison requires React to affect parse timing and
grant kind without changing values or making iterator calls.

**Settled reads (L3).** The open B4 transfer for `SB` covers chunk 0
and the iterator cells. The
write sites of `WS` that `SB` reaches are the parse that makes an
object, and the write of a Blob position by a reference
(`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
That reference is counted in the handler of the parse, and the cell
becomes `INITIALIZED` only when the count is zero. The proposed L3 transfer requires each Blob position to be written
before its cell status is set, including a deferred return through `u`. A Blob is a leaf of the decoded tree.
No write site of B4 writes a property of a Blob: `createBlob` makes
it with `new Blob(model.slice(1), {type: model[0]})`, and a reference
writes the slot that holds it. Its `size` and `type` are those of
its construction, which keeps the bytes and the normalized type by
the client construction premise of LLP 0127 B1 and HR. For a Blob,
B5 declares only `b.size`, `b.type` and the kind tests. Blob bytes
and the identity of a Blob are not declared (B5, B10), so no read of
`PB` depends on them.

**EOF.** Under complete receipt, every row at a Blob ID and every part
and type row precede EOF (LLP 0127 B5, LLP 0128 B5). In addition to
the entries of B12, the sweep finds these entries of
`response._chunks`:

- **The chunk at each `b`.** A lookup before its row makes it
  `PENDING`
  (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
  Its row resolves it in place
  (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
  With a listener it initializes at once. Its parse reads only its
  type and part definitions, which precede it (LLP 0128 B4), so it
  ends `INITIALIZED` with `reason` `null`, as chunk 0 in B11. With no
  listener it stays a recipe until a lookup initializes it in place.
- **Part and type definitions.** `resolveBuffer` and `resolveText`
  make each one `INITIALIZED` with `reason` `null` at its row
  (`Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`).
- **The outline `u`.** If its parse waited on a `b`, it was `BLOCKED`
  until the row at the last missing `b`. The handler then initializes
  it with the handler reason (line 2061 of the same file). That
  reason is `null` in production: each handler starts with the reason
  `null`, and outside the error paths, which A2 excludes, the only
  write of another reason is in a development block (line 3955).

The proposed EOF check would require `settleChunkOnClose`
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`)
to find no `PENDING` chunk. For the initialized entries it would
check the `null`-reason case and the returning `error` call on the
closed sequence controller, as in B11. A cell first parsed after EOF looks up IDs whose
rows arrived before EOF. So `getChunk` returns the existing entry, and
does not make the error chunk that it makes for a missing ID after
close (line 1966 of the same file).

**Proposed claim for `SB`.** The B5–B8 transfer to establish concerns `SB` with `ΠS` and `≈`, the
certified observation of LLP 0158 B7 for `MB1`, under items 1–6
above, the premises of B1 and `T`, `WS`, `RS`, `RW` and `EL`. Take an
input of `SB`, `ΠS`, code of `PB` with `T`, and two schedules that
complete and satisfy `RS`. The proposed comparison requires equality of the two sampled host observations. *Explanation.* The membership above and B8. The steps above are the
Blob cases of the steps that B8 uses.

**What does not transfer.** Each names its first missing premise or
obligation in the order of B9.

- **LLPs 0127–0128 in their own ledger-off profile.** `D` is a
  pinned flag-on class. Without LG no bridge covers the Blob tasks, so
  L1 for the pinned build has no argument: LG (LLP 0158 B1 item 7) is
  the first missing premise.
- **Blobs that are not benign.** A `File`, an instance of a subclass,
  a Blob with an own property or modified built-ins: the host premise
  for their `type` and stream of LLP 0158 B10.
- **Host read code that runs authored code, calls React or enters
  Flight.** L1: HR.
- **Shared Blobs, failed or canceled reads, rejection and abort.** L1,
  as in LLP 0158 B10.
- **Blob bytes, Blob identity and other reads.** L4, as in B10.
- **The development profile.** L2 and L3, as in B10.

Several Blob leaves in one return are outside LLPs 0127–0128, but
inside `D` through the widening of LLP 0158 B13. The proposed B8
comparison would use the same premises there.

### B15: Standalone repeatable roots of LLP 0130

Prose-only. **Inputs `SX`.** An input of `SX` is `U = {sequence: I}`
of LLP 0130 B1 with successful outcomes. `I` is a fresh plain async
iterable. Its only protocol member is a stable own
`Symbol.asyncIterator` data property, and that function returns a
fresh native async generator `g ≠ I`. `g` has a fixed finite list of
successful yields and one successful return, which can be
`undefined`, with the value, freshness, stability, profile and host
premises of LLP 0126 B1. Its outcomes can hold the optional fresh Blob
leaves of LLPs 0127–0128. Let `SX0` be the inputs with no Blob leaf
and `SXB` the inputs with at least one. Take the premises of LLP 0130
B1–B5, for `SXB` also those of LLPs 0127–0128, and add these
premises. LLP 0130 does not state them:

1. **G, generator and method code.** Neither the body of `g` nor the
   method function of `I` makes a `react-dom` call, a hint or a Flight
   API call, or reads, writes or calls another handle (LLP 0156 B1
   item 3, which LLP 0157 B1 item 4 applies to the method function).
2. **LG, ledger.** The execution premise of LLP 0156 B12, as B12
   states it for `SU`, applied also to the method function of `I`
   (LLP 0157 B1 item 6). LLP 0130 B1 states the ledger-off profile, so
   LG is a new premise.
3. **For `SXB`: BB, HR and BD.** Items 2–4 of B14, that is items 3, 5
   and 6 of LLP 0158 B1.
4. **Client and delivery.** The pinned production client, made
   without `unstable_allowPartialStream` (LLP 0130 B1, A2 of LLP 0161
   B1). P1–P5 of LLP 0155 B1 for the handle, with P2 replaced by the
   reader structure of LLP 0157 B4 (LLP 0160 B1): P1 is the pinned
   client with the producer, transport and service premises of
   LLP 0130 B1–B5, P3 holds for `ΠX` below, whose only other call is
   the factory call of that reader structure, P4 is A6 of LLP 0161 B1,
   and P5 is the two size conditions of LLP 0130 B3. NS, SV, IN and
   H1–H3 of LLP 0160 B1, with SV the service of LLP 0157 B6, and for
   `SXB` also that of LLP 0158 B8. A1–A7 of LLP 0161 B1.

For `SX0`, the bounds of item 5 of LLP 0156 B1 are those that
LLP 0130 states: the ID and length conditions of LLP 0130 B2 are those
of LLP 0128 B3 with zero Blob counts, that is the bounds of LLP 0126
B3, and with `k = 1` the maximum ID is `1 + R1 + D1` (LLP 0157 B12
item 2). The size conditions of LLP 0130 B3 are the bounds of
LLP 0157 B4. They are the two storage premises of LLP 0110, for the
designated prefix and for each reservation before `C`, which
LLP 0126 B4 states for one reader, taken for the combined demand of
both readers. They hold for `SX0` and `SXB`.

**Program `ΠX`.** This is `Π` of B1 for one `X` field with two
readers:

1. One path-D registration `then(f0)` on chunk 0, made after
   `createFromNodeStream` returns.
2. `f0` gets the decoded root `v`. It reads `v.sequence` once. That is
   the decoded iterable `J`: the `X` row passes `false` to
   `startAsyncIterable`, which stores the iterable and not an
   iterator
   (`Source packages/react-client/src/ReactFlightClient.js:6075@f732f2ad70f3`,
   LLP 0130 B3). `f0` calls the factory of `J` twice. This gives the
   readers `ρ = 1, 2`. Then, in a fixed order, it makes `c(1,1)` and
   `c(1,2)` no-argument calls `next()` on the iterators of the two
   readers, and it stores the chunk of call `m` of reader `ρ` in `C`
   at the position (1, `ρ`, `m`). Then it calls `render(e)` once, as
   in B1.
3. Nothing else, as in B1 item 3.

The counts are fixed before the schedule and can be larger than
`t = n + 1`. Each call is `next()` with no argument, and the program
writes no iterator, chunk or buffer, so P3 holds.

**Two factories.** The two factory calls of `f0` are the two distinct
factory calls of LLP 0130 B1, and there are no others. `PB` makes no
factory call, because a method of the iterable is not a declared read
(B5), and React makes none (B3). Each factory call makes an iterator
with its own read index `0`. It reads no slot of the buffer, changes
no state of the controller and does not reach the producer
(`Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`,
LLP 0130 B3). So it adds no client step, chunk or registration. The
two readers and their fixed counts satisfy LLP 0157 B1 item 5 with
`r = 2`.

**Listener demand and the fixed program.** LLP 0130 B1 admits more
programs than `ΠX`. Calls and subscriptions can be staggered, and
returning listeners can issue further demand. LLP 0157 B1 item 5 also
lets a call come from a listener of any reader. `ΠX` makes both
factory calls and all `next()` calls in `f0`, and it registers on no
cell. `f0` runs at the root grant, in a `then` call of the program or
in a client step at a step boundary of every controller (B1). React
makes no `next()` call and no factory call, and its entries `noop`,
`onResolution` and `settle` make no call of the program (B3). So no
call of `ΠX` or of React runs in a fill, a wake or the close loop of
the controller. The wake transient
of LLP 0157 B4 then has no call of `ΠX` in it. The proposed transfer
would check the pending clause at each call of `ΠX`. B15 proposes
that comparison for `ΠX` only. B16 gives the candidate for `ΠL`.

**Membership in `D`.**

- **`SX0` is `MX1`.** `U` is `MX1` of LLP 0157 B12. Each condition is
  checked here:
  - **One field.** The root of LLP 0130 B1 is the root of LLP 0126 B1
    with one own field, `sequence`, and no other field. So it has no
    other iterator field and no ordinary part. The key satisfies the
    key restrictions of LLP 0107, as for `SU` in B12.
  - **Item 1 of LLP 0157 B1.** `I` is the iterable of LLP 0130 B1, and
    `g ≠ I`. Only the walk calls the method, once: the walk calls it
    once (LLP 0130 B2), and LLP 0130 B1 excludes any external
    enumeration and any other protocol, hook or alias that exposes
    `I` or `g`. `g` satisfies LLP 0126 B1 for its field, with outcomes
    in the LLP 0107 domain of LLP 0126 B1 and, in `SX0`, no Blob leaf.
  - **Item 2.** LLP 0157 B12 replaces it by the one-field rule above.
  - **Item 3.** `I` and `g` are fresh, and no other protocol, hook or
    alias exposes them (LLP 0130 B1). Every reference identity in the
    outcome trees is fresh and distinct, and no outcome embeds the
    generator, a Promise or another handle (LLP 0126 B1). So no
    outcome holds `R`, `I`, `g`, a Promise or another handle. With
    `k = 1` and no ordinary part the clauses across fields and parts
    are vacuous.
  - **Item 4.** Item 2 of LLP 0156 B1 is the fixed outcomes of
    LLP 0130 B1, which do not depend on flush, receipt or client
    calls. Item 3 of LLP 0156 B1 is G.
  - **Item 5.** `ΠX`, with `r = 2` (above).
  - **Item 6.** LG.
  - **Premises of `M`.** With `k = 1` and no ordinary part, items 1 and
    3 of LLP 0156 B10 hold with no Promise, Date or ordinary object.
    Item 5 of LLP 0156 B1 is the profile of LLP 0126 B1, which
    LLP 0130 B1 keeps, with LG for the flag and the bounds above.

  B1 puts `MX1` in `D`.
- **`SXB` is an `X`-field `MB1`.** `U` is `MB1` of LLP 0158 B12 whose
  one field is an `X` field of LLP 0157 B1 with `r = 2` readers with
  fixed counts. The checks of `SX0` hold for it, except that the
  outcomes have Blob leaves and that BD (item 6 of LLP 0158 B1)
  replaces the bounds with zero Blob counts. Item 1 of LLP 0157 B1 holds for the field
  with the Blob leaves as the one exception, which item 2 of LLP 0158
  B1 admits. LLP 0158 B1 item 1 replaces item 2 of LLP 0157 B1, and
  LLP 0158 B12 replaces that item by the one-field rule. Items 2–7 of
  LLP 0158 B1:
  - Item 2: LLP 0130 B1 takes the optional Blob leaves of LLPs
    0127–0128, any finite number in the yields (LLP 0128 B1) and at
    most one in the return (LLP 0127 B1).
  - Item 3 is BB.
  - Item 4: no Blob occurs twice (LLP 0128 B1). With one field and no
    ordinary part, a Blob is reachable from `R` only through its own
    outcome.
  - Items 5 and 6 are HR and BD.
  - Item 7 is LG. Host read code is not authored code of the request
    and adds no execution under this request (HR).

  LLP 0159 B1 names `MB1` as a base input, and `MRF` of LLP 0159 B19
  admits zero new fields. So `U` is in `D`.

`ΠX` is `Π` of B1 for one `X` field with two readers. The open B8 obligation for `SX`
with `ΠX` uses the premises of `D`, LLP 0130 and items 1–4 above, plus LLPs 0127–0128
for `SXB`.

The rest of this section names the steps of B3–B7 that are specific
to two readers of one `X` handle, so that the claim can be checked for
`SX`. It uses LLPs 0157–0161 through `D`. It is not a second explanation
that avoids them.

**Flag bridge.** LLP 0157 B8 adds three steps of the one field to the
bridge of LLP 0156 B12, and LLP 0157 B12 item 5 carries them to
`MX1`: the alias arms of LLP 0156 B12 run only in the ordinary part,
which is empty. For `SXB`, LLP 0158 B12 item 7 adds the Blob steps of
LLP 0158 B9, as in B14. The proposed flag comparison would check IDs, pending units and
rows against the ledger-off run and use the six B11 call sites to
check that `_ledgers` stays `null` at EOF.

**Site delivery.** For `SX0`, the proposed transfer uses LLP 0160 B11 to check B2–B7
and B9 of LLP 0160 for the sites. The candidate grant cases are eager
and late. For `SXB`, LLP 0160 B1 item 4 takes the `X` handle with the
Blob leaves of LLP 0158 B12, and a grant can also be deferred
(LLP 0160 B4), in the dispatch of the row at the last missing `b`, as
in B14. The proposed comparison uses shared designated cells (LLP 0157 B5, relation 1) to place React entries from both readers in the same resolve array. The corresponding delivery obligation is one call per matching registration with the cell’s result object (LLP 0160 B3). `ΠX` registers on no cell, so `f0` is not among them.

**`RJ` and `EX` for `SX`.** The word has no hint row: LLP 0126 B1
excludes externally invoked hints, and G excludes hint calls in `g`
and in the method function. The proposed `RJ` transfer uses these no-hint cases. For `SXB`, the
candidate deferred-grant case is the `createBlob` call and React
entries, as in B14. The proposed `EX` transfer uses the B3 conditions. React
registers only on the cells in `C`. It never registers on chunk 0, on
chunk `s`, which holds `J`, on an outline, on a chunk at a Blob ID or
on a definition, because no `$@` names them and they are not in `C`.

**Sharing and surplus wrappers.** The proposed comparison uses three candidate relations from LLP
0157 B5. Relation 1 would require a shared designated cell and
retained result object (LLP 0130 B4). Relation 2 would require
distinct sites for two calls by one reader. Relation 3 would require
surplus calls at the same ordinal `k > t` to share one retained
cell when `k ≤ LC`, taking separate fast-path chunks otherwise. `LC` depends on the schedule. So in one
run the positions (1, 1, `k`) and (1, 2, `k`) of `C` can hold one
chunk or two, and a surplus result object is `{done: true}` or
`{done: true, value: undefined}`. B5 puts wrapper shape, wrapper
identity and relation 3 outside `≈`. It declares no identity test and
no own-key read of a result object, and `r.done` and `r.value` are
congruent for both surplus shapes under IN. In each run each `use`
position reads its own chunk in every render (B7 item 2), also when
another position holds the same chunk. The proposed tree comparison would allow relation 3 to vary between
runs under those read conditions. This uses the statement of LLP 0157
B5 that the returned chunks and the result wrappers are not named
allocations. B15 applies it as it stands, adds no ruling, and lets
both readers make calls past `t`.

**Settled reads and EOF.** The proposed B4 transfer covers chunk 0
and the iterator cells. It uses the one-initialization and
retained-result conditions of LLP 0130 B4 for a shared cell.
For `SXB`, it also requires the Blob writes to precede the cell
status change, as in the proposed B14 transfer. The iterator cells are in
the buffer of the controller, not in `response._chunks` (LLP 0160 B11
item 2). The entries of `response._chunks` are those of B12, and for
`SXB` also those of B14. The proposed EOF transfer uses the non-partial close sweep and
the error-routing case after the controller’s `C` latch (LLP 0130
B5). The check would require retained entries to survive and be
read by later `ΠX` calls or React `then` calls.

**Proposed claim for `SX`.** The B5–B8 transfer to establish concerns `SX` with `ΠX` and `≈`, the
certified observation of LLP 0157 B5 and B7 for the `X` handle, with
LLP 0158 B7 for Blob leaves, under the premises of LLP 0130, for
`SXB` also those of LLPs 0127–0128, items 1–4 above, the premises of
B1 and `T`, `WS`, `RS`, `RW` and `EL`. Take an input of `SX`, `ΠX`,
code of `PB` with `T`, and two schedules that complete and satisfy
`RS`. The proposed comparison requires equality of the two sampled host observations. *Explanation.* The
membership above and B8. The steps above are the cases of two readers
of one `X` handle of the steps that B8 uses.

**What does not transfer.** Each names its first missing premise or
obligation in the order of B9.

- **LLP 0130 in its own ledger-off profile.** `D` is a pinned flag-on
  class. Without LG no bridge covers the run, so L1 for the pinned
  build has no argument: LG is the first missing premise.
- **Programs of LLP 0130 B1 that are not `ΠX`.** A factory call or a
  `next()` call outside `f0`, such as staggered calls in a later
  callback or demand from a returning listener. B16 covers those in
  `ΠL`, and the end of B16 names the first missing obligation for the
  others.
- **Ordinary Rejecting `X`, the Q64 input and the Q65 pair.** L1, as
  in B10.
- **Blobs that are not benign, other host reads, shared Blobs and
  failed reads.** As in B14.
- **Chunk, wrapper or result identity and shape reads.** L4, as in
  B10.
- **The development profile.** L2 and L3, as in B10.

### B16: Staggered and listener-issued demand

Prose-only. `Π` of B1 makes every call in `f0`. The family programs
admit more. A single-shot call can come from a listener of any handle
(LLP 0156 B1 item 4). A factory call can come at any time after the
root is observed, and a call can come from a listener of any reader
of any handle (LLP 0157 B1 item 5). LLP 0130 B1 lets calls and
subscriptions be staggered and lets returning listeners issue further
demand. This section widens `Π` to a class `ΠL` of such programs. It
keeps one `render` call in `f0`, and it captures the render input
there.

**Program `ΠL`.** A program of `ΠL` is a finite tree of **nodes**,
fixed before the schedule. Each node is a function of the program.
The root node is `f0` of `Π` item 1. Each other node `h` is the
resolve function of one path-D registration `then(h)` that its
**parent** node makes. Each node has a fixed finite list of actions,
in this order:

1. **Calls.** Factory calls on the decoded iterable of an `X` field,
   and no-argument `next()` calls. A `next()` call is on the one
   iterator of a single-shot handle (P2 of LLP 0155 B1) or on a reader
   that the node or one of its ancestors made.
2. **Registrations.** Path-D registrations `then(h')` with one
   argument, each on the chunk that a call of the node or of one of
   its ancestors returned. Each `h'` is a child node.
3. **Render.** Only in `f0`: one call `render(e)`, last, as in `Π`
   item 2.

`f0` reads the handles from `v` and stores the chunk of each of its
own calls in `C` at the position (field, reader, ordinal), as in `Π`
item 2. Another node reaches a handle, a reader or a chunk only
through a binding that an ancestor made. These rules hold:

- **Fixed lists.** The list of a node does not depend on its argument,
  on an outcome, on the order or the step of a grant, on EOF or on
  identity. A node can read its argument, but its list does not depend
  on what it reads. So each reader makes a fixed finite number of
  calls, as LLP 0156 B1 item 4 and LLP 0157 B1 item 5 require, and the
  next call or `then` of each node is fixed by its list. P8 of
  LLP 0155 B1 is a premise of its B9 for the whole program. Which node
  makes the next call of the trace can depend on the order of
  callbacks, so a program with a node other than `f0` can fail P8.
  B16–B19 do not take P8 and do not use an induction over the trace
  order of calls. They take these fixed lists in its place. With
  item 1 and the next rule, P3 holds.
- **No writes.** No node writes a decoded value, a result object, an
  iterator, a chunk, a buffer or an entry of `C`.
- **No other API or trigger.** No node calls a React API other than
  the one `render` of `f0`. No node registers on chunk 0 again, on a
  `$@` chunk or on any chunk other than an iterator site that a call
  of the program returned. No node uses `catch`, `finally` or
  `await`, or starts a host job: a timer, `queueMicrotask`, an event
  listener or another trigger.
- **Return.** Each node returns normally (NS of LLP 0160 B1), and
  gives no input to the response (P4).

A program of `Π` is a program of `ΠL` with no registrations other
than `then(f0)`. `ΠS` of B11–B14 and `ΠX` of B15 are programs of `ΠL`.

**Names.** A reader is named by the node that makes its factory call
and the index of that call in the list of the node. The one reader of
a single-shot handle is named by its field. A call is named by its
field, its reader and its **ordinal**: the number of calls of that
reader in the trace up to and including it.

**Lemma N, proposed condition.** A check for a completed run of an input
of `D` under `ΠL` and `RS` would require each node to run exactly once.

*Explanation.* Induction on the depth of the node. The base would require `f0` to run once at its root grant
(LLP 0161 B5). A node other than `f0` runs only as the
resolve function of its registration. Its parent runs once, so it
makes that registration once. The child case requires one call for its path-D registration on an
iterator site, using the proposed LLP 0160 B3 transfer and the
LLP 0160 B6 callback case. When React
entries are on the same resolve array, each entry before it returns
(consequence 2 of B3), so the loop reaches it.

The proposed call correspondence requires the fixed count for each reader and matching calls by field, reader and ordinal in both completed runs. The certified observation `≈` of B5 is over these names.

**Lemma O, proposed ordinal condition.** A check would require the
`m`-th call of `f0` on a reader to have ordinal `m`.

*Explanation.* A reader that a call of `f0` uses is the iterator of a
single-shot handle or a reader that `f0` made. Before `f0` the program
has made only the registration `then(f0)`, and only `f0` reads `v`.
Inside `f0` the calls come before the registrations. A child node runs
only in a registration of its parent or later (LLP 0160 B4), so no
node other than `f0` runs before the last call of `f0`. React makes no
call (B3).

The proposed transfer would map each position (field, reader, `m`)
of `C` to chunk ordinal `m` for that reader, using the
`C[i][ρ][m]` row of B5.

**Ordinals outside `f0` are not positional.** A call of another node
need not have the same ordinal in every run. Example: `f0` makes a
reader `ρ` of an `X` field, makes a call `a` on one handle and a call
`b` on another handle, and registers `then(h1)` on the chunk of `a`
and `then(h2)` on the chunk of `b`. `h1` and `h2` each make one call
on `ρ`. LLP 0160 B7 gives no order between grants on cells of
different handles. So the call of `h1` has ordinal 1 in a run where
`h1` runs first and ordinal 2 in a run where `h2` runs first, and the
chunk on which a child of `h1` registers changes with it. So B16
names a call outside `f0` by its ordinal, not by its node. It claims
no equality at a node other than `f0`. It does not use the pairing of
LLP 0160 B9. That pairing names a registration by the ordinal of the
call that returned its chunk, and in this example that ordinal depends
on the order of the callbacks. The proposed item 4 of `EX` would allow that variation because the
derived tree reads only the render input.

**`RJ` for `ΠL`.** The proposed transfer of `RJ` to `ΠL` uses the B3 cases and these
two additions.

1. A node calls no React API other than `render` in `f0`. So the
   React code in a client step is still only `noop`, `settle`,
   `onResolution` and the `render` of `f0`.
2. No node runs inside React code. React passes only `noop`,
   `onResolution` and `settle` to `then` (B3 items 2–4). A `then` call
   calls only its own resolve function (L1 of LLP 0160 B2). A parse
   that it starts calls no function of the program (IN) and wakes no
   list (W of LLP 0161 B4). By L5 of LLP 0160 B2 and the deferred kind
   of LLP 0160 B4, every other call of a function on the list of an
   iterator site is in a row dispatch. So a node runs in a client
   step or inside the `then` call of its parent that registers it,
   and never in a React render, commit or listener job.

The proposed `RJ` check would prohibit nesting React jobs and nodes
and require renders and commits in jobs after `f0` returns, using
`EL` and item 1. A node can run
before, between or after React jobs, as the rows and the calls decide.

**`EX` for `ΠL`.** The proposed `EX` transfer uses `ΠL` in place
of `Π`. Three steps of the argument change. The steps for the effect of
one React `then`, items 1 and 3, the parse timing and the delivery of
React entries stay as in B3.

1. **The call program.** The proposed Lemma N check expects one run of each node and the
   calls of its list. Each call returns the chunk of its site by the
   site law at the call: LLP 0155 B7 for a single-shot reader,
   LLP 0157 B4 for an `X` reader, with the wake transient for a call
   inside a wake, and LLP 0156 B6 across handles, as LLP 0160 B6
   states for callbacks. React makes no call and moves no cursor
   (B3), and no React `then` writes a controller field (item 3 of the
   effect of one React `then` in B3). The proposed comparison would require the named calls of `ΠL` and
   the outcome corresponding to each ordinal
   (LLP 0155 B5, LLP 0157 B5). The trace order of the calls of nodes
   other than `f0` can differ between runs. The family arguments admit
   any interleaving of calls with rows and with each other
   (LLP 0156 B6, LLP 0157 B7), so this is a schedule fact.
2. **Shared arrays.** Item 2 of the effect of one React `then` uses
   that `Π` registers only on chunk 0. Under `ΠL` a node can be on the
   same resolve array as React entries: on a chunk in `C`, on a
   designated cell that a call of `f0` and another call share
   (relation 1 of LLP 0157 B5), or on a retained surplus cell shared
   by relation 3. The positions of the React entries in the array
   depend on the steps of the renders. Each React entry returns and
   acts on no Flight state and on no state of the program (`RJ`,
   consequence 2). So the React entries between two nodes of one loop
   change nothing that a node or the client reads. The nodes of the
   array are called in their order of registration, with the one
   result object of the cell (L5 of LLP 0160 B2, LLP 0160 B3). Each
   call by a node during the loop is the reentrant call of
   LLP 0160 B6.
3. **Grant steps of the nodes.** A React `then` can parse a cell
   before the program does (B3). A later registration of a node on
   that cell is then granted inside its `then` call, or, when the
   parse ended `BLOCKED`, in the dispatch of the row at the last
   missing Blob ID `b`. A registration on a `PENDING` cell is granted
   in the step that completes the cell, whatever React entries the
   array holds. Each of these is a grant kind of LLP 0160 B4 for a
   registration of the program, made at a step boundary or inside a
   callback (LLP 0160 B6). Items 1–3 of the claim do not depend on the
   grant step: the outcome of a call is fixed by its ordinal, and a
   decoded value by the input and its row (B4). So B16 needs no
   comparison of grant steps, grant kinds or the trace order of nodes
   between runs, and it claims none.

The proposed comparison checks the calls, outcomes and decoded
values at authored positions against the family descriptions for
`ΠL`. Item 4 would use Lemma N with LLP 0160 B3.

**Render capture.** One render reads one input. `f0` calls `render`
once, after its calls, with `v` and `C`. No node writes `C`, a decoded
value or a result object, and no node calls React. So the render
input is fixed at that call, and every render and retry reads the
same `v` and `C` (B4 and the rules of `ΠL`). A call of another node returns a chunk that is
in `C` only when it shares a cell with a call of `f0` (relations 1
and 3 of LLP 0157 B5). That chunk is admitted through `C`, so the
later call adds no chunk to the reads. The other chunks of later
calls are not admitted chunks (B2 item 5), and React never reads or
registers on them.

**Proposed transfer.** The B4–B8 obligations concern `D` with `ΠL` in place of `Π`. Take an
input of `D`, a program of `ΠL`, code of `PB` with `T`, and two
schedules that complete and satisfy `RS`. The proposed comparison requires equality of the two sampled host observations.

*Explanation.* The rules of `ΠL` make it a program of the families
(LLP 0156 B1 item 4, LLP 0157 B1 item 5). The proposed check uses Lemma N to match named calls and Lemma O
to match positions of `C`. Its `EX` condition would require `≈` for
the two runs with their React registrations, as in B5. The proposed B4 transfer uses that no node writes a decoded value or a result object and that the client write sites are those of B4. The proposed B5 comparison uses the row of `C` from Lemma O. The B6 and B7 obligations carry over
as they are: there is one `render`, in `f0`, and the renderer reads
only `v`, `C` and the results of `use`. Equal sampled host observations would require the proposed B8 transfer.

**Instances.** The claim needs only membership in `D`.

- **`SX` of B15.** The proposed membership argument reuses B15 for a program of `ΠL` with exactly two factory calls at any nodes, in place of `ΠX`. Its reader premise is LLP 0157 B1 item 5 with `r = 2` and fixed counts. The open transfer concerns the programs of LLP 0130 B1 in `ΠL`: staggered
  factory and `next()` calls, subscriptions on more than one
  outstanding result, and demand from returning listeners. The
  rendered calls are the calls of `f0`. A reader with no call in `f0`
  adds no position to `C`. The proposed comparison requires the B15 flag bridge, site delivery, sharing, settled reads and EOF steps, with the LLP 0157 B4 wake transient for a call inside a wake.
- **`SB` of B14 and `SU` of B12 in `D`.** A program of `ΠL` with one
  reader per handle in place of `ΠS`. Item 4 of LLP 0156 B1 holds with
  a fixed count. `SU` is in `D` only under the premises of `M`
  (B12).
- **Direct carries.** The direct carries of B11–B13 for `SR`, `SRH`,
  `SUH`, `SW` and `SWH` state their `RJ`, `RJ-H` and `EX` steps for
  `ΠS`. B18 lifts them to `ΠL` and `ΠN`.

**Outside `ΠL`.** Each case names its first missing obligation.

- **A write to the render input after `render`.** Take an input
  of `D` with a field whose word puts row 0 before the row of item 1.
  `f0` makes call 1 on its reader, stores its chunk at (1, 1, 1),
  registers `then(h)` on that chunk and calls `render(e)`. `A`
  renders a `ul` with one `li` with literal text for each entry of
  the list of `C` for (1, 1). `h` makes call 2 and stores its chunk at
  (1, 1, 2). That write is outside `ΠL`. In a schedule where the row
  of item 1 is dispatched before the first React render job, `h` runs
  first, and the tree has two `li`. In a schedule where that row comes
  in a later data callback, after the first commit, the commit has
  one `li`. The write to `C` schedules no React work, and the class
  has no state, so no later render reads `C`. The final tree has one
  `li`. Both schedules use the service and sampling conditions of
  `RS`. In each, the program writes the render input after submission,
  so neither is in the B8 domain. This source example is outside the
  fixed render inputs of Q61 ([R-088](../docs/support/rulings.md#r-088)).
  It supplies no execution witness or counted FAIL.
- **A render or a render input outside `f0`.** A `render` call in a
  node other than `f0` first breaks `RS` item 1, which puts the one
  `render` in `f0`. [R-095](../docs/support/rulings.md#r-095) admits
  serviced later submission for the separately checked fixed
  programs, with the list immutable at submission. Those programs
  use their own capture and service correspondence. A node that puts
  the chunk of its call in the submitted list changes that list after
  `render`, as in the preceding example. With the example of the ordinals above, that chunk can
  hold item 1 in one run and item 2 in the other, when the two items
  differ.
- **Lists that depend on an outcome or on order.** Outside LLP 0157
  B1 item 5, LLP 0156 B1 item 4 and the fixed lists above: L1, with no
  family argument.
- **Path N, other triggers and other chunks.** Lemma N, `RJ` and
  `EX` for `ΠL` are stated only for path-D nodes on iterator sites.
  B17 admits `await` on an iterator site and one form of `for await`
  in a wider class `ΠN`. `catch`, `finally`, the other path-N forms,
  timers and other host triggers, and registrations of the program on
  chunk 0 again or on a `$@` chunk stay outside, with L1 first missing
  (end of B17). A host trigger also needs a service premise that it
  runs.
- **Several `render` calls.** L6, as in B10.
- **Throwing nodes and reentrant input.** L1, as in B10 (NS, P4).

### B17: Path-N nodes: `await` and `for await`

Prose-only. B16 keeps path N out of `ΠL`. This section admits two
path-N forms in the nodes of `ΠL` other than `f0`: `await` on an
iterator site, and one `for await` loop over a reader that only the
loop and `f0` call. It uses the delivery of LLP 0160 B5, the host
premises H1–H3 of LLP 0141 B7 as LLP 0160 B1 states them, and `EL` of
B3. It adds one host premise, `FA`, for the loop.

**Program `ΠN`.** A program of `ΠN` is a program of `ΠL` with these
changes.

1. **Segments.** A node other than `f0` can be an async function. Its
   code before its first `await`, and its code after each `await`, are
   **segments**. Each segment is a node with a list as in B16, and
   the rules of `ΠL` hold for it, except the ban on `await` and the
   additions of items 2 and 3. The first segment is the node of
   B16: the resolve function of a path-D registration. The client
   calls it in an expression statement and drops the promise that it
   returns: inside `then`
   (`Source packages/react-client/src/ReactFlightClient.js:368@f732f2ad70f3`)
   and in a wake (line 732 of the same file, in `wakeChunk`,
   `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
   L1 and L5 of LLP 0160 B2 state these two calls, and L5 states that
   `wakeChunk` ignores the return value. Each later segment is a
   **path-N node**.
2. **Await.** The last action of a segment can be one `await c`. `c`
   is a chunk that a call of the segment or of an ancestor returned,
   as for a path-D registration of B16. The next segment of the
   function is the child of this registration.
3. **Loop.** The last action of an async function can be one loop
   `for await (const x of t) { B }`. `t` is one of these: the decoded
   iterable of an `X` field, the one iterator of a single-shot field,
   or a reader that `f0` made. The **loop reader** is the reader that
   the loop calls. No call on it is made outside the loop, except
   calls of `f0`. The body `B` is a fixed list of calls and path-D
   registrations, as items 1 and 2 of the list of a node in B16. It
   has no `await`, no loop, no `break`, `continue`, `return` or
   `throw`, and its list does not depend on `x`.
4. **`f0` stays synchronous.** `f0` is not an async function. It has
   no `await` and no loop. No node uses `catch`, `finally`,
   `Promise.resolve`, `Promise.all` or another combinator, `then` on a
   native promise, or a host job of B16.

**Synchronous prefix.** The first segment of an async function runs
in its grant, as a node of B16: in a row dispatch, or inside the
`then` call of its parent. Its last action runs there too. An `await`
reads the `then` of its chunk and queues J1 in that grant (H1). A loop
that starts in the first segment reads the method and `next` and
makes its first call in that grant (`FA`). Only the code after an
`await`, and so each later step of a loop, runs in a J2.

**Host premise `FA`.** ECMAScript `for await` on the Node host, for a
loop of item 3. It reads the async-iterator method of `t` once and
calls it with receiver `t` and no argument. It reads `next` of the
result once. Each step calls that `next` with the iterator as receiver
and no argument, and awaits the returned value as `await` does under
H1. It then reads `done` of the result. If `done` is true, the loop
ends with no further read or call. If not, it reads `value`, binds
`x`, runs `B` and starts the next step. An abrupt exit of the body
reads `return` of the iterator and calls it only if it is callable.
LLP 0141 B7 states the same serial drain: the loop makes its next call
only after J2 of the previous call.

**Source facts of the loop.**

- For an `X` field, the async-iterator method of `t` is the factory
  (`Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`).
  Each call of it makes a new iterator with its own read index 0. So
  the loop makes one factory call, and the loop reader is new. Only the
  iterator record of the loop holds it, so no other call reaches it.
- For a single-shot field and for a reader that `f0` made, the method
  returns the iterator itself
  (`Source packages/react-client/src/ReactFlightClient.js:4077@f732f2ad70f3`).
  So the loop continues that reader.
- `next` is called with no argument, so it passes the test at line
  4202 of the same file (P3 of LLP 0155 B1).
- An iterator of the client has only the own properties `next` and the
  async-iterator method
  (`Source packages/react-client/src/ReactFlightClient.js:4082@f732f2ad70f3`).
  Its prototype is `Object.prototype`, which has no `return` under IN.
  So a close of the loop would read `return` and call nothing. In
  `ΠN` the body has no abrupt exit, and the loop ends only at a result
  with `done` true, which reads no `return`. So a loop of `ΠN` never
  closes its iterator, and the program makes no `return` or `throw`
  call on an iterator.

**Lemma S: the loop is a fixed serial chain.** Fix a loop of `ΠN` in
an input of `D`. Let `M` be the number of items of the field of its
reader (LLP 0155 B5, LLP 0157 B5), and let `m0` be the number of calls
of `f0` on the loop reader. `m0` is 0 when the loop makes the reader.
Let `n = M + 1 − m0` if `m0 ≤ M`, and `n = 1` if not. The proposed loop correspondence requires exactly `n` calls at ordinals `m0 + 1, …, m0 + n` and `n − 1` executions of the body.

*Explanation.* The loop starts in a node other than `f0`, so after the last
call of `f0` (Lemma O). Only the loop and `f0` call the loop reader
(item 3),
and the loop makes its call `j + 1` only after J2 of its call `j`
(`FA`). So the call `j` of the loop has ordinal `m0 + j`. By the
outcome law (LLP 0155 B5, LLP 0157 B5), ordinal `k` gets an item with
`done` false for `k ≤ M`, the terminal with `done` true at `M + 1`,
and a result with `done` true for `k ≥ M + 2`, in either surplus shape.
The `await` of each step gets that result object (Lemma NN below,
joint induction). The proposed check expects `done` false for `j < n` and true at
`j = n`.

The proposed schedule correspondence matches the loop to a fixed chain of `n` calls, each after the preceding J2, with one body execution after each of the first `n − 1` J2. The induction on `j` explains that matching obligation.

**Fixed-chain reduction.** LLP 0156 B1 item 4 and LLP 0157 B1 item 5
ask for counts that do not depend on outcomes. The count of the loop
depends on the `done` that it reads. So B17 does not claim that the
loop program meets those items as written. It reduces the loop for
each input. `M` is fixed by the input and `m0` by the program, so
`n` is fixed. The chain of `n` calls is a program whose counts depend
on no outcome, so it meets those items and P8 of LLP 0155 B1. The proposed reduction would compare each completed run with a
chain run using the exclusive reader, before applying the family
conditions to the loop.
B17 does not claim it for other loops (below).

**Lemma NN, proposed node count.** A completed-run check for `D`
under `ΠN` and `RS` would require each node to run once. A body node
would be named by its loop and step `j < n` from Lemma S, with one
execution at each such step.

*Explanation.* Induction on the depth of the node, with Lemma N of B16 for
a path-D node. For a path-N node, its parent segment runs once, so it
evaluates its `await c` once. Under H1 the `await` makes one native
promise `P`, reads the `then` of `c` once, which is the client `then`
by IN, and enqueues one job J1. H3 runs J1. J1 calls that `then` with
the two resolve functions of `P`. This is a path-D registration with
both functions present, so the proposed check from LLP 0160 B3 and B5 would require one
resolve call with the site result object `o` and no reject call. Under H2 that call fulfills `P` with `o` and
enqueues one job J2, the reaction of the `await`, which is the only
reaction on `P`. H3 runs J2 once. The proposed continuation check expects one execution with `o`.
For the loop it would use the `FA` steps and the count in Lemma S.

**Joint induction.** Within a loop, assume the prefix through
`j − 1` was serviced. Lemma S identifies the next call as ordinal
`m0 + j` using that prefix and reader exclusivity. For this call
apply just the one-registration part of Lemma NN, from J1 through
the grant to J2, without assuming the number of loop steps. The
outcome law fixes `done` for that ordinal. This establishes whether
the body runs at `j` and whether a next step is owed. Apply the node
induction to the body and its descendants after establishing that
body execution. At the outer level, start each child proof only
after its parent has made the triggering call or registration.
This ordering gives the loop count and node count without taking
either complete count as a premise of the other.

**Direct delivery and promise jobs.** The two paths put the code of a
node in different places.

- **Path D.** A node of B16 runs in its grant: in a row dispatch, for
  an eager or deferred grant, or inside the `then` call of its parent,
  for a late grant (LLP 0160 B4). Its parent can be a path-N node, so
  that `then` call can be inside a J2.
- **Path N.** J1 is a job. The grant of its resolve function is inside
  J1, when the cell is `INITIALIZED` at J1 or J1 parses a ready recipe,
  or in a row dispatch, for an eager or deferred grant. That grant runs
  only the native resolve function. Under H2 it reads `then` of `o`,
  finds none, fulfils `P` and enqueues J2. It runs no code of the
  program and no React code. The code after the `await` runs only in
  J2.
- **No nesting.** By `EL`, J1 and J2 start only when no other code of
  the realm runs. So a path-N node never runs inside a client step,
  inside a `then` call, inside `f0`, inside another node or inside a
  React render, commit or listener. A path-N node runs only after `f0`
  returns.

**`RJ` for `ΠN`.** The proposed `RJ` transfer uses the B16 argument and these additions.

1. J1 is a client step of B3: one `then` call with its parse and
   grants. It calls only the resolve function of `P`, which calls no
   React code.
2. J2 runs code of the program. That code makes factory and `next()`
   calls, path-D registrations, and `await`s. The factory and `next()`
   make a chunk or an iterator and call no function of a list (line
   4199 of the client, LLP 0155 B4). A `then` call grants only its own
   resolve function (L1 of LLP 0160 B2), so a path-D child can run in
   J2. An `await` reads the `then` of a chunk, a data property of its
   prototype
   (`Source packages/react-client/src/ReactFlightClient.js:404@f732f2ad70f3`),
   and enqueues J1. So no React code runs in J2.
3. React never calls a resolve function of the program. React passes
   only `noop`, `onResolution` and `settle` to `then` (B3 items 2–4),
   and `settle` resolves a native promise of React.

The proposed `RJ` check would prohibit nesting between React jobs
and path-N jobs and require renders and commits after synchronous
`f0` returns. It otherwise leaves job order to the host.

**`EX` for `ΠN`.** The proposed `EX` transfer uses `ΠN` in place of
`ΠL`. The steps of B16 change as follows.

1. **The call program.** The proposed check uses Lemma NN for executions of each node and
   Lemma S for calls of each loop. A call of a first segment runs in the
   grant of that segment (synchronous prefix), and so does the first
   call of a loop that starts there. That grant is a grant of B16, so
   item 1 of `EX` in B16 gives the site of the call, with LLP 0160 B6
   for a call inside a callback and the wake transient of LLP 0157 B4
   for a call inside a wake. A call in J2 is at a step boundary of
   every controller (`EL`), so its site is that of the site law
   (LLP 0155 B7, LLP 0157 B4, LLP 0156 B6). The proposed comparison would require the outcome of each call to
   match its ordinal and the named calls to match across completed runs.
2. **Shared arrays.** A resolve function of a J1 can be on one resolve
   array with React entries and with path-D nodes. It returns normally
   (H1), acts on no Flight state and no state of the program, and only
   settles `P` and enqueues J2. The proposed item 2 of `EX` would use that case.
3. **Grant steps.** The `then` of J1 is a call in a job, at a step
   boundary of every controller, as a React `then` is (B3). So it is a
   grant kind of LLP 0160 B4, and the parse timing of B3 covers a
   parse inside J1. Items 1–3 of the claim do not depend on the grant
   step.
4. **Delivery.** The proposed path-N check expects one resolve call and one J2
   with the site result object (LLP 0160 B5,
   Lemma NN). Each path-D registration is as in B16.

**Render input and later ordinals.** `f0` is synchronous and no
path-N node runs before it returns. The proposed comparison uses Lemma O and the capture of `v` and
`C` in `f0` as in B16. A first segment, or
the first step of a loop that starts in it, can run inside a late
grant in a `then` call of `f0`, after the calls of `f0` and before
`render`. The candidate transfer uses the absence of writes by that segment
and by other path-N nodes, and the absence of React API calls in
those nodes. It would require the outcome at each position of `C`
to match its fixed ordinal.

The ordinal of a call of a path-N node that is not a loop call can
depend on the schedule. The example of B16 holds with `await` in place
of `then`: the order of the two J2 follows the order of the two
resolve calls, and LLP 0160 B7 gives no order across handles. Path N
also reorders one reader. LLP 0141 B9 gives a run in which a path-D
callback of call 2 runs before J2 of call 1, though cell 1 settles
first. Its form with `Promise.resolve` is outside `ΠN` (item 4). This
form is in `ΠN`: `f0` makes calls 1 and 2 on one reader and
registers `then(a)` on chunk 1. The first segment of `a` registers
`then(h)` on chunk 2 and ends with an `await` on chunk 1. The second
segment of `a` and `h` each make one call. When the rows of items 1
and 2 come after `f0` and in one data callback, `h` runs in the fill
of item 2 before J1 and J2 (`EL`), and its call has ordinal 3. When
item 2 comes in a later data callback after J2, the call of the second
segment has ordinal 3. B18 states this example for a single-shot root.
So B17 names such a call by its ordinal only, and claims no equality
at a node that makes it, as B16. Lemma S fixes the ordinals
of the loop calls. A loop chunk is in `C` only when it shares a cell
with a call of `f0` (relations 1 and 3 of LLP 0157 B5), so the loop
adds no chunk to the reads.

**Proposed transfer.** The B4–B8 obligations concern `D` with `ΠN` in place of `Π`. Take an
input of `D`, a program of `ΠN`, code of `PB` with `T`, and two
schedules that complete and satisfy `RS`, with H1–H3 for each path-N
registration and `FA` for each loop. The proposed comparison requires equality of the two sampled host observations.

*Explanation.* As in B16, with Lemma NN for Lemma N, Lemma S for the counts
of the loops, and `RJ` and `EX` for `ΠN`. The proposed B4 transfer uses the absence of node writes. The B5 obligation uses the row of `C` from Lemma O, and the B6 and B7 obligations retain their original form. Equal sampled host observations would require the proposed B8 transfer.

**Instances.** As in B16, the claim needs only membership in `D`.
For `SX` of B15, a program of `ΠN` with exactly two factory calls,
the factory calls of loops included. A `for await` over the iterable
makes a new reader for each loop (LLP 0130 B3, LLP 0141 B7). For `SB`
of B14 and `SU` of B12 in `D`, a program of `ΠN` with one reader per
handle. A `for await` over the stream value continues the one reader,
which is the serial drain of LLP 0110 B4. `SU` is in `D` only under
the premises of `M` (B12). B18 proposes extending the direct comparisons of B11–B13.

**Outside `ΠN`.** Each case names its first missing obligation.

- **An `await` or a loop in `f0`.** Then `f0` does not run to its
  `render` in one step. Lemma O and `RJ` are stated only for a
  synchronous `f0`. L1 is the first missing obligation. A `render`
  after an `await` is also outside `RS` item 1.
- **A loop reader with other calls.** If a node other than `f0` and
  the loop calls the loop reader, the loop count depends on the
  schedule. Example: `M = 1`, `m0 = 0`, and a node `h` makes one call
  on the reader. If the call of `h` has ordinal 1, the loop gets the
  terminal at its call 1 and runs the body 0 times. If the loop call 1
  has ordinal 1, the body runs once. So a path-D registration in the
  body is made in one run and not in the other. L1 is the first
  missing obligation.
- **Other loop forms.** A body with `await`, a loop, `break`,
  `continue`, `return` or `throw`, a body list that depends on `x`, and
  code after the loop. A close calls no method of the client iterator,
  which has no `return` (line 4082). But B17 describes no exact count for
  these loops. L1 is the first missing obligation.
- **Other outcome-dependent programs.** A loop that tests `done` by
  hand, recursion on outcomes and other lists that depend on an
  outcome. B17 gives no exact structural result for them: L1, as in
  B16.
- **Other path-N forms and triggers.** `Promise.resolve`,
  `Promise.all` and the other combinators, `then` on a native promise,
  `catch`, `finally`, an `await` on chunk 0, on a `$@` chunk or on a
  value that is not a chunk, timers, `queueMicrotask` and other host
  triggers. L1 is the first missing obligation. A host trigger also
  needs a service premise that it runs.
- **Rejection and throwing nodes.** No iterator cell is rejected in
  the domain (LLP 0160 B1). A segment that throws is outside NS: L1,
  as in B10.

### B18: Direct carries under `ΠL` and `ΠN`

Prose-only. B16 and B17 outline the proposed extension of B8 under `ΠL` and `ΠN` for the inputs
of `D`. The direct carries of B11–B13 do not go through `D`, and they
state their `RJ`, `RJ-H` and `EX` steps for `ΠS`. This section proposes the corresponding transfer for each input set
under its premises, replacing `ΠS` by a program of `ΠL` or `ΠN`. It uses no membership in `D`, and it does not use
LLPs 0134, 0159 or 0161.

**Inputs and programs.** Let `Σ` be one of the input sets `SR` and
`SRH` of B11, `SU` and `SUH` of B12, and `SW` and `SWH` of B13, with
the premises that its section states. Each input has one single-shot
field, `sequence`, with the stream ID `s = 1` and `M` items. A
**direct program** of `Σ` is a program of `ΠL` or of `ΠN` for this
input. The input has no `X` field, so the program makes no factory
call, and each call is a `next()` call on the one iterator
`it = v.sequence`. So the program has one reader (P2 of LLP 0155 B1),
and its calls have no argument (P3). A loop of `ΠN` is over `it`, and
its loop reader is `it`. So a program of `ΠN` with a loop has one
loop, and every call outside `f0` is a call of that loop (item 3 of
B17). P4 holds by the return rule of B16 and NS. P5 is read as in
the section of `Σ`. P6 is NS and P7 is H1–H3 (LLP 0160 B1). `ΠS` is
the direct program with no node other than `f0`.

**P8 is not a premise.** P8 of LLP 0155 B1 is a premise of its B9
for the whole program: which call or `then` the program makes next
depends only on the outcomes that it has observed, and not on timing,
row dispatch, EOF or host hint effects. A direct program with a node
other than `f0` can fail it (Later ordinals below). In place of P8,
B18 takes the fixed list of each node (B16) and, for a loop, the
fixed-chain reduction of B17. B18 uses LLP 0155 B4–B7, which do not
read P8, and not its B9. So for `SR` and `SRH` B18 takes the premises
of B11 with P1–P7 and these lists in place of P1–P8. For `SU`, `SUH`,
`SW` and `SWH` it takes the premises of B12 or B13, which name
P1–P5, NS and H1–H3, with the same lists.

**Names and the count.** A call is named by its ordinal `k` on `it`.
The proposed fixed-count correspondence uses Lemma N of B16 or Lemmas NN and S of B17 to match one execution per node and `n` calls per loop. The target count `N` sums the counts of the node lists and the loop. `≈S` of B11
is the observation of the root contents and of the outcome of each
call `k ≤ N`.

These lemmas use LLP 0160 B3, B5 and B6 for one registration, and
the root grant for `f0`. For `SR` and `SRH`, LLP 0160 B1 item 1 takes
the handle of `F` with each input of `F`. For `SU`, `SUH`, `SW` and
`SWH`, B12 and B13 read the facts of the argument of LLP 0160 B3 for the
handle directly: the site law of LLP 0155 B2–B7, a cell parse with no
wait and no halt or error path (B12 items 1–3, B13 steps 4–5). The
argument in LLP 0160 B5 and B6 add only these facts: a parse inside a
callback reads the same definitions, chunk `U` or chunk `u`, and a
call inside a wake gets the site of its ordinal (LLP 0155 B7). B12
item 1 includes LLP 0155 B7. The proposed transfer uses those lemmas for each `Σ` with
that reading. For the root, Claim B of B11 replaces LLP 0161 B5
(step 1 below).

**The steps for the hint-free inputs.** Take an input of `SR`, `SU`
or `SW` and a direct program.

1. **Root acquisition and delivery.** Claim A reads the rows and the
   fact that the program holds only chunk 0 before the start row. A
   direct program makes only `then(f0)` before `f0` runs, and `f0`
   runs after the root row. Those are the cases for proposed Claim A. Claim B would check the
   list of chunk 0. No node registers on chunk 0 again (B16), and no
   segment awaits it (end of B17). The proposed Claim B would require only `f0` on that list and one
   call with `v`. N and NN use that candidate base case.
2. **The outcome of each ordinal.** The proposed check would use the outcomes of LLP 0155 B5 and B7 for
   ordinal `k`: item `k` for `k ≤ M`, the
   terminal at `M + 1`, and done with `undefined` after it. LLP 0155
   B7 covers a call inside a wake, inside the terminal wake and
   inside the close loop, and a `then` before the row, during a wake
   or after EOF. For `SU` and `SW` this is item 1 of B12, with the
   terminal of B13 step 7 for `SW`.
3. **Calls after EOF.** Under `ΠS` every call is in `f0`. `then(f0)`
   comes before the first data event (step 1 of the argument of
   Claim A), so `f0` runs in the dispatch of the root row, before
   EOF. A node of a direct program can call after EOF. The row `s:C`
   precedes EOF (P1), so the controller is closed at EOF. At EOF
   `reportGlobalError`
   (`Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`)
   writes `_closed` and `_closedReason` of the response (lines
   1572–1573) and calls `resolveLedgerTotalsAtClose` (line 1574),
   which is the ledger step of B11. Then the sweep calls
   `settleChunkOnClose` for each entry
   (`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`).
   For the initialized stream chunk it calls `error` of the
   controller, which returns at once because the controller is closed
   (`Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`,
   line 4183).
   The `next` function reads only `buffer`, `closed` and the read
   index of its closure, and it makes a pending chunk only when
   `closed` is false
   (`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
   The proposed EOF check would require a call after EOF to get the
   same site at that read index as after the latch, either a retained
   cell or the fast path
   (LLP 0155 B4–B5).
4. **L1 without an order of calls.** The proposed check uses steps 2 and 3 to compare calls by their
   ordinal outcomes and requires `N` calls per completed run. It
   would compare `≈S` across two completed runs. This step uses no order
   of calls. The equality step of LLP 0155 B9 orders the calls by an
   induction under P8, and B18 does not take P8 (above). In a direct
   program the next call or `then` of each node is fixed by its list,
   and the next call of a loop by `FA` and the `done` that it reads.
   But which node makes the next call of the trace depends on the
   order of callbacks and jobs. So B18 does not use that induction,
   and it uses only the outcome of each ordinal and the count `N`. For a loop, Lemma S reduces the
   loop to the fixed chain of B17 for the input.
5. **Fixed capture.** The proposed transfer of Lemma O uses the synchronous `f0`
   and its calls before registrations. It would require the
   ordinals `1, …, c0` and the chunk of ordinal `k` at (1, 1, `k`)
   in `C`. The absence of node writes and React calls supplies the
   cases for the proposed B16 capture and B5 row `C[i][ρ][m]`.
6. **Site delivery (L2).** The proposed check expects one call with the site result object
   for each path-D registration (LLP 0160 B3, with B6
   inside a callback). It expects one resolve call and one J2 for each path-N registration (LLP 0160 B5 under H1–H3). No cell of `Σ` is deferred,
   so each grant is eager or late.
7. **`RJ`.** The proposed `RJ` transfer uses the B16 and B17 cases for `ΠL` and `ΠN`.
   Their one input-dependent step is that the client calls no React
   DOM dispatcher. The words of `SR`, `SU` and `SW` have no hint row
   (B11, B12, B13 step 8).
8. **`EX`.** The proposed `EX` comparison uses the B16 and B17 steps with the parse
   forms of B11 for `SR`, and of B12 for `SU` and `SW` (B13 step 8),
   in place of those of LLPs 0158 and 0159. Two calls of a
   single-shot handle never share a chunk (LLP 0155 B6, LLP 0160 B3).
   So a node is on one resolve array with React entries only on a
   chunk of a call of `f0`, which is in `C`. Each React entry returns
   and acts on no Flight state, which supplies the case for the proposed item 2 of `EX` in B16. A
   parse at any step boundary, or inside a callback (LLP 0160 B6),
   reads only initialized definitions, or chunk `U` or `u`, which is
   resolved or initialized after `s:C`. The proposed comparison would require the same value.
9. **L3 and EOF.** No node writes, and no parse of `Σ` makes a
   reference (B11, B12, B13 step 5). Those premises supply cases for the proposed L3 transfer of B11–B13. A call
   adds only a cell or a fast-path chunk. A cell is not in
   `response._chunks` (L2 of LLP 0160 B2), and a fast-path chunk is a
   new chunk that only its call returns (line 4207 above). So the EOF
   sweep finds the entries of B11–B13 and acts on them as those
   sections state.

**The inputs with hints.** Take an input of `SRH`, `SUH` or `SWH`
and a direct program.

1. **No nesting with the hint path.** The hint path runs only in the
   dispatch of a hint row, which is a client step. It calls neither
   the client nor the program, and it registers on no chunk (`RJ-H`
   item 2). So no node runs inside a hint dispatch. A node makes only
   `next()` and `then` calls and `await`s, also in a loop. None of
   them dispatches a
   row: each row is dispatched in a data callback of the Node stream
   (LLP 0160 B7 item 8). So no hint dispatch runs inside a node. J1
   and J2 are jobs. By `EL` they start outside every data callback,
   so a hint dispatch and a path-N job do not nest.
2. **No job from the hint path.** The hint path queues no microtask
   and schedules no React work (`RJ-H` item 1). The executor of `_p`
   only sets handlers, and no code of the program registers on `_p`
   (item 4 of B17). So the hint path adds no job to the queue of H3.
   The later React listeners of the new elements are inert (`RL`),
   and HE covers the later host code.
3. **`SRH`.** LLP 0155 B1 and LLP 0160 B1 item 1 take `R`. Claims A
   and B read only the regular rows and chunk 0, and the hint case
   ignores the row ID (B11). The proposed transfer would apply steps 1–9 to `R`, replacing
   the input-dependent step of `RJ` with `RJ-H`. The proposed `EX`
   and L3 checks use the hint path case with no chunk access. B11 reads P8 for `R`, with
   its clause that the program does not depend on host hint effects.
   B18 does not take P8. The list of each node of a direct program
   depends on no read, so no list depends on a host hint effect. This
   is the hint clause of P8 for each node, and the consumer premise of
   item 5. B18 claims no whole-program P8 for `R`.
4. **`SUH` and `SWH`, steps 1–4.** The base input, the ledger flag,
   the reduction to LLP 0143 and the dispatcher premise of B12 and
   B13 read no step of the program. They hold as stated.
5. **The consumer premise.** LLP 0143 B1 and B6 ask for a consumer
   program that is fixed before the schedule and does not depend on
   host hint effects. A direct program is fixed before the schedule,
   and the lists of its nodes depend on no read. So each of its
   steps reads the client state and makes the calls that its lists
   fix.
6. **Slice transfer with nodes.** The proposed comparison for `ST` of B13 and LLP 0143 B6 for `SUH`
   would include **program state**. It has these parts:
   - the controller and its read index, and the bindings of the
     nodes;
   - the set of nodes that have run, with, for each async function,
     the segment that it has reached and its pending `await`: the
     chunk that it awaits, and whether its J1, its resolve call or its
     J2 is still to come;
   - for each loop, its step `j` and the pending `await` of that step;
   - the **projected queue**: the J1, the J2 and the React jobs that
     are queued, in their order, with the extra host tasks of item 7
     left out.

   Inside a slice a path-D node runs only in a completion, as a
   listener call of that completion or inside a `then` call of a node
   that runs there. Its list is fixed. The handles, readers and chunks
   that it reaches are bindings of its ancestors, which the induction
   carries. A first segment that runs there can end with an `await`,
   which queues one J1, or start a loop, which makes its first call
   and queues one J1 (synchronous prefix of B17). A completion can
   call the resolve function of a J1 that has run, which queues one
   J2 (H2). No code after an `await` runs inside a slice (B17). So,
   with the same program state after the previous completion, a
   completion makes the same calls, registrations and grants, and
   queues the same jobs in the same order, with the same effects. The induction would use the hint case from items 1 and 2 and
   check the proposed `ST` relation with nodes.
7. **Jobs and slice boundaries.** Two sequences must be kept apart.
   The **paired sequence** of a run is its slices, its J1 and J2, with
   the path-D nodes that a J2 grants, and its React jobs, in their
   order. The host queue of the run of `R` also holds the `load` and
   `error` tasks of the elements that the hints insert, and the host
   code that HE names. The re-split has no hint row, so its run has
   none of them. They are **extra entries** of the host queue of `R`,
   not entries of the paired sequence. By `EL` each one starts outside
   every slice and every job. Its React code is the listener code of
   `RL`, which writes only `return_targetInst`,
   `isInsideEventHandler`, the bits of `state.loading`, the
   pending-load mark, the state of `_p` and a new empty queue. It
   calls no code of the program or of the client, schedules no React
   work, and queues no job, because no code of `PB` or of the program
   registers on `_p`. HE covers its host code. So an extra entry
   changes no program state, no client state and nothing that a React
   render or commit of `PB` reads.

   By `EL` each job starts outside every data callback, so it falls
   between two slices. J1 is queued by an `await` in a segment, and J2
   by a resolve call in a completion or in J1. The React jobs are
   queued by the `render` of `f0` and by `onResolution` and `settle`
   in the same completions. The proposed induction of item 6 would compare the program
   state and projected queue after each paired slice and job. By
   item 2 the hint path adds no job to it. H3 runs the promise jobs in
   FIFO order, and B8 takes any order of the React jobs. The proposed transfer would match the paired sequence in `R`
   between slices with a schedule of the client re-split. The extra entries fall
   between entries of the paired sequence and change nothing that the
   paired sequence reads. An
   empty text row completes in the same slice in both splits
   (item 4 of LLP 0143 B6), so the grants in its completion and the
   jobs that they queue are also in that slice. A slice-wise deletion
   of the hint bytes would not keep this: a J2 between the two slices
   could see the yield in one run and not in the other (LLP 0143 B6).
8. **Erasure.** Step 6 of `SUH` in B12, or step 6 of `SWH` in B13,
   supplies cases for the proposed comparison under the direct
   program. It would reuse the `SU` or `SW` byte-partition cases to
   compare the root, sites, outcomes, callbacks and EOF sweep of
   `R` with the client run.

**Proposed claim.** The B5–B8 transfer to establish concerns each `Σ` with a direct program of `ΠL` or
`ΠN` in place of `ΠS`, and `≈S` over the `N` calls. For `SRH`, `SUH`
and `SWH` the claim is for the container only, under HD, HN, CD, HL,
HE and SIR of B21 for the run of `R`. It takes P1–P7 of LLP 0155 B1 and the fixed lists of B16 in
place of P8. For `ΠN` it also takes H1–H3 for each path-N
registration and `FA` for each loop. Take an input of `Σ`, a direct
program, code of
`PB` with `T`, and two schedules that complete and satisfy `RS`. The proposed comparison requires equality of the two sampled host observations.

*Explanation.* Steps 1–9, and for hints items 1–8, describe the proposed L1–L3,
root, site delivery, `RJ` and `EX` checks. B5 would use the row of
`C` from step 5, and B6 and B7 would use one `render` in `f0`. Equal sampled host observations would require the proposed B8 transfer. For
the inputs with hints, the hint writes are outside the container
(`RJ-H` item 3), the mutation tracking of the hint path changes no
read of a render or a commit, `RL` and HE hold, as in B11–B13.

**Completed runs and liveness.** Steps 1–9, Lemmas N, NN, S and O and
the ordinal outcomes describe proposed obligations on a completed run. Completion
is a premise, as in B11–B13: both schedules complete, SV holds, and
for `ΠN` H3 runs each job. B18 describes no liveness of the client, of
React or of a job. No model result is a premise: not the demand,
split and composition models of LLPs 0151–0155, LLP 0143 B8 or the
models of LLPs 0145 and 0146. Their owed programs are programs of
calls and `then` calls under the fairness of the models. B18 does not
map a program of `ΠL` or `ΠN` to them.

**Later ordinals.** `≈S` holds the outcome of each ordinal `k ≤ N`.
The node that makes the call of ordinal `k`, and so the result object
that a node gets, can depend on the schedule, also with one reader.
Example: `f0` makes calls 1 and 2 on `it` and registers `then(a)` on
chunk 1. `a` is an async function. Its first segment registers
`then(h)` on chunk 2 and ends with an `await` on chunk 1. Its second
segment makes one call, and `h` makes one call. `f0` runs in the
dispatch of the root row, before the item rows. So both cells are
reserved before their rows, and their grants are eager. When the rows
of items 1 and 2 are in one data callback, `a` runs in the fill of
item 1, `h` runs in the fill of item 2, and J1 and J2 of the `await`
run only after that callback (`EL`). Then the call of `h` has
ordinal 3. When the row of item 2 comes in a later data callback,
after J2, the call of the second segment has ordinal 3. Both are
completed schedules of B8. Neither call is in `C`, and the renderer
reads no chunk outside `C`. So B18 claims no equality at a node other
than `f0`, and it does not decide whether the ordinals of path-D
nodes on one handle depend on the schedule. The proposed correspondence uses the loop-call ordinals described in Lemma S. Those calls are
also outside `C`.

**Limits.** Each names its first missing obligation.

- **Programs outside `ΠN`.** As at the end of B16 and B17: L1.
- **Several readers and arguments.** A single-shot handle has one
  reader, and another argument to `next` throws (P2 and P3 of
  LLP 0155 B1). L1, as in the exclusions of B11.
- **Hints after a later suspension and `$` keys.** As in the
  exclusions of B11.
- **Membership in `D`.** B18 does not put `SRH`, `SUH`, `SW` or
  `SWH` in `D`. `SR` and `SU` are in `D` with the premises of `M`,
  and B16 and B17 cover them there. `SW` is in `D` only with the
  ledger premise of LLP 0156 B12 added (B13 step 4).
- **Other renderers and reads, the development profile.** L2–L6, as
  in B10.

### B19: Joint single-shot roots under the premises of LLP 0156 B1

Prose-only. B11–B13 and B18 address one single-shot field. This section
proposes a comparison for a root with `k ≥ 2` single-shot fields, under the premises of
LLP 0156 B1 and not those of `M`, with a direct program of `ΠL` or
`ΠN`. It first states what is already in `D`.

**Inputs `SJ`.** An input of `SJ` is an input `R` of LLP 0156 B1:
a fresh plain record with own fields `f1, …, fk`, `k ≥ 2`, and no
other field, where `fi` holds a fresh native async generator `gi`
that satisfies LLP 0126 B1 for its own field, with items 1–5 of
LLP 0156 B1. The premises are those of LLP 0156 B1, B11 and its
Boundary contract: the main-only production profile of LLP 0126 B1,
so a client made without `unstable_allowPartialStream`; no authored
ledger use, the premise of LLP 0148 B2, with the bridge of LLP 0156
B2; the ID, length and array bounds of LLP 0156 B1 item 5; and the
successful transport and service of LLP 0156 B7 with the flush cut of
LLP 0135. Add P1–P5 of LLP 0155 B1 for each handle, read through
LLP 0156 B6, and NS, SV, IN and H1–H3 of LLP 0160 B1, with SV read as
LLP 0156 B7. These generators are in `SJ` as fields:

- the generator `g0` of the form `R1` of a family of LLPs 0151–0154
  (LLP 0156 B9), and of LLP 0150 as B11 admits it;
- a generator of `SU` (B12);
- the generator `g0` of `SW` (B13 step 1, where LLP 0126 certifies
  `R1`).

A root of `SJ` can mix these kinds. Let `si = i` be the stream ID of
`fi` (LLP 0156 B3), `ni` the number of items of `gi` and `ti = ni + 1`
its terminal ordinal.

**Scope against `D`.** With the premises of `M`, an input of `SJ` is
`M` of LLP 0156 B10 with `k ≥ 2` and no ordinary part, as `SR` is
with `k = 1` (B11). `MRF` admits zero new fields, so the input is in
`D`, and B8, B16 and B17 already cover it under `Π`, `ΠL` and `ΠN`.
B19 is not new for such an input. It is a second explanation, with other
premises. B19 takes the premises of LLP 0156 B1 and does not take the
premises of `M`: not the execution premise of LLP 0156 B12, not the
host, bound and disjointness items of LLP 0156 B10, and not the
premises of LLP 0134. B19 does not decide whether one of the two
premise sets implies the other. B13 step 4 states the same split for
one field: `SW` is in `D` only with the ledger premise of LLP 0156
B12 added. B19 uses no membership in `D`, and it does not use
LLPs 0134, 0159 or 0161, or LLP 0156 B10 and B12.

**Programs.** A **direct program** of `SJ` is a program of `ΠL` or
`ΠN` for this input. The input has no `X` field, so the program makes
no factory call. Each call is a `next()` call on one of the
iterators `it_i = v.fi`, and each handle has one reader, `it_i` (P2).
A loop is over one `it_i`, and only that loop and `f0` call `it_i`
(item 3 of B17). So two loops are over two different handles. As in
B18, the program takes P1–P7 of LLP 0155 B1 and the fixed lists of
B16 in place of P8. The direct program with no node other than `f0`
is `Π` of B1 for `k` single-shot fields.

**Names and the count.** A call is named by its field `i` and its
ordinal `m` on `it_i`. Lemmas N and O of B16 and Lemmas NN and S of
B17 supply these cases for the proposed transfer to `SJ`: the root grant
of `f0` is Claim B below, in place of LLP 0161 B5; the proposed LLP 0160 B3, B5 and B6 transfer concerns each handle, because LLP 0160 B1 item 2 names each
single-shot handle of the root of LLP 0156 B1; and the outcome law is
LLP 0155 B5 for each handle (LLP 0156 B6 and B9). The proposed comparison requires the same count `Ni` of calls on `it_i` in completed runs. `≈J` is the
observation of LLP 0156 B6: the root with its `k` handles, and the
outcome of each call `(i, m)` with `m ≤ Ni`.

**Proposed server correspondence.** These conditions identify the
LLP 0156 obligations that B19 would use under its B1 premises.

1. **Disjoint keys and outcomes.** Each job runs to its end with no
   other job inside it. The dedupe map holds `R`, the generators and
   the objects of each return tree, and a job of handle `i` hits only
   an entry that a job of handle `i` wrote. The stale `modelRoot`
   that a job finds is never read (LLP 0156 B2 items 2 and 3).
2. **Job frames.** A task frame and a stream task frame restore the
   row size on exit (LLP 0156 B2 item 4). The first pass and each task
   retry set `currentUnit` and restore it (items 3 and 4 of LLP 0148
   B2), and the class reaches those items once per task or job (bridge
   of LLP 0156 B2).
3. **Ledger flag.** The rows that a job of handle `i` pushes, and its
   IDs relative to the counter at its start, are those of the same job
   in the single-field run of `gi`. Every row has the tag `x`, `T` or
   `C`, a binary tag of LLP 0107, or no tag. So no row has a ledger
   tag `K`, `Y`, `Q`, `Z` or `F` or the hint tag `H`, and no model
   string is `$y` (bridge of LLP 0156 B2).
4. **Word.** The word begins with the `k` start rows in field order,
   then the root model, which refers to each `si`. Each later block is
   one job of one handle. Each definition and writer row precedes the
   row that refers to it, in the same block, and no row refers to a
   row of another handle. The rows at `si` are the items of `gi` in
   order and then `si:C` (LLP 0156 B3 and B4). The projection to
   handle `i` is the word of the single-field run of `gi` without its
   root model, with the IDs renamed by an increasing map (LLP 0156 B4
   item 3).
5. **Debt and close.** While a handle still owes a job,
   `pendingChunks ≥ 1`, so the response closes only after the last
   `si:C` of every handle. Every empty row has a later nonempty row,
   and the proposed LLP 0156 B5 comparison would require the same row
   sequence across byte partitions.
6. **Service.** Under complete FIFO delivery and the service of
   LLP 0156 B7, every row reaches the client. The producer does not
   read a step of the client program (LLP 0156 B1 item 2).

**The client steps.** Take an input of `SJ` and a direct program.

1. **Root acquisition (Claim A for `SJ`).** By server fact 4 the
   start rows of all `k` handles precede the root row, and the program
   holds only chunk 0 before them. So, as in step 2 of the argument of
   Claim A in B11, each start row `si:x` makes a new `INITIALIZED`
   stream chunk at `si` with the iterator `it_i` of its own controller
   (LLP 0156 B6). The parse of the root row revives each marker of
   `si` through `getOutlinedModel` and `createModel`, as in step 3 of
   that argument. No key is `then`, by the key restrictions of LLP 0107
   that LLP 0156 B1 takes. So chunk 0 becomes `INITIALIZED` in its
   first parse, with a new record `v` whose own fields are `f1, …, fk`
   in order, holding `it_1, …, it_k`. The parse waits on no chunk and
   makes no reference.
2. **Root delivery (Claim B for `SJ`).** The proposed Claim B uses the B11 cases. No regular row other than the root row names ID 0: each
   reserved ID is at least 1 (LLP 0156 B3), and no outcome tree holds
   `R` (LLP 0156 B1 item 1), so no walk writes a reference to 0. No
   node registers on chunk 0 again (B16), and no segment awaits it
   (B17). The proposed base case for Lemmas N and NN expects one `f0` call
   with `v`.
3. **The outcome of each call.** Each start row makes its own buffer,
   latch and indices, and a row at `si` reaches only the controller of
   handle `i` (LLP 0156 B6). So the controller of handle `i` sees the
   projected word of server fact 4. The proposed check uses LLP 0155 B4, B5 and B7 for that word
   (LLP 0156 B9). It expects call `m` on `it_i` to receive item `m`
   of `gi` for `m ≤ ni`, its return at `ti`, and done with
   `undefined` thereafter, including wake, close loop and post-EOF
   calls.
   A fill of handle `j` can wake a node that calls `it_i`. No fill of
   handle `i` runs then, and the call changes no state of another
   controller (cross-handle calls of LLP 0156 B6). The decoded
   outcome is the authored projection that LLP 0126 B4 certifies for
   `gi`, with fresh and distinct references (LLP 0126 B1). B19 reads
   no other shape fact. In particular it does not carry the facts of
   B13 step 7 for a field of `SW` through the projection: the declared
   reads of B5 need only the authored projection.
4. **Calls after EOF.** By server fact 5 every `si:C` precedes EOF.
   So every controller is closed at EOF, and the proposed transfer of B18 step 3 uses the per-handle cases: the sweep calls `error` of each closed controller,
   which returns at once, and a call after EOF gets the site of its
   read index after the latch.
5. **L1 without an order of calls.** The proposed comparison uses steps 3 and 4 to match call outcomes
   by field and ordinal, and would check `Ni` calls on `it_i` per
   completed run and agreement on `≈J`. As in
   step 4 of B18, this uses no order of calls, within a handle or
   across handles.
6. **Fixed capture.** The proposed transfer of Lemma O and the B16 capture would require
   chunk ordinal `m` of `it_i` at `(i, 1, m)` of `C`.
7. **Site delivery (L2).** The proposed check expects one call with the site result object
   per path-D registration (LLP 0160 B3, with B6
   inside a callback). It expects one resolve call and one J2 per path-N registration (LLP 0160 B5 under H1–H3). There is no Blob, so each
   grant is eager or late.
8. **`RJ`.** The input-dependent step of `RJ` is that the client calls
   no React DOM dispatcher. No `gi` makes a hint call (LLP 0156 B1
   item 3), and by server fact 3 no row has the tag `H`, so no row is
   a hint row.
   The proposed transfer of `RJ` uses that case for `ΠL` and `ΠN`.
9. **`EX` across handles.** The proposed transfer of `EX` from B16 and B17 uses the parse forms of B12 for each handle. Two calls of one handle
   never share a chunk (LLP 0155 B6, LLP 0160 B3), and two handles
   have different controllers and so different cells. So a node is on
   one resolve array with React entries only on a chunk of a call of
   `f0`, which is in `C`. Those entries can be on chunks of several
   handles. Each React entry returns and acts on no Flight state, so
   the proposed array correspondence uses item 2 of `EX` in B16. A React `then` on a
   cell of handle `i` can parse it at any step boundary. That parse
   reads only definitions and the writer of handle `i`, which precede
   the row of the cell in the same block (server fact 4) and are
   `INITIALIZED`, or resolved and initialized in place, as B12 and
   B13 step 5 state for one handle. The proposed comparison would require equal values at the allowed
   parse steps. A call of a node on `it_i` inside a fill of handle `j` is the
   cross-handle call of step 3.
10. **L3 and EOF.** No node writes, and no parse makes a reference:
    each parse of handle `i` finds its definitions and writer
    initialized or initializes them at once, as in B11, B12 and B13
    step 5 for one handle. These are the cases for the proposed L3 check. At EOF the ledger step of B11
    finds `_ledgers` `null`, because no row has a ledger tag and no
    model string is `$y` (server fact 3). The sweep finds chunk 0 as
    in B11, each `si` with its closed controller (step 4), and the
    definition and writer chunks of each handle as B12 and B13 step 6
    find them for one handle, because the rows of each handle are its
    projected rows (server fact 4). A call adds only a cell, which is
    not in `response._chunks`, or a fast-path chunk (step 3 of B18).

**Proposed claim.** The B5–B8 transfer to establish concerns `SJ` with a direct program of `ΠL` or `ΠN`
in place of `Π`, and `≈J` in place of `≈`. Take an input of `SJ`
with the premises above, a direct program, code of `PB` with `T`, and
two schedules that complete and satisfy `RS`, with H1–H3 for each
path-N registration and `FA` for each loop. The proposed comparison requires equality of the two sampled host observations.

*Explanation.* Steps 1–10 describe the proposed root, L1–L3, site delivery, `RJ`
and `EX` checks for the direct program. The proposed B4 check uses
the absence of node writes and new parse references. The proposed B5
check uses `≈J`: the declared reads of
records, dense arrays and scalars read only the authored projection
that LLP 0126 B4 certifies for each outcome, the row of `C` comes from
step 6, and the row of a result object from LLP 0155 B5 for each
handle. No identity is a declared read, so B19 needs no alias
partition across handles. The proposed B6 and B7 transfers use one `render` in `f0`. Equal sampled host observations would require the proposed B8 transfer.

**Completed runs and later ordinals.** As in B18: the checks above are proposed under the premise of completion, and no model
result is a premise, not the model of LLP 0156 B8. B19 describes no
liveness. The example of B16 holds with `it_3` in place of the `X`
reader `ρ`: `f0` makes one call on `it_1` and one on `it_2`, and two
nodes on their chunks each make one call on `it_3`. The item rows of
`it_1` and `it_2` can reach the client in either order, because the
blocks of different handles alternate in any order that the jobs
allow (LLP 0156 B1 item 2 and B4). LLP 0160 B7 gives no order of
grants across handles either. So the ordinal of each of those calls
on `it_3` depends on the schedule. The example of B18 holds for one
handle. So B19 claims no equality at a node other than `f0`.

**Joint roots with other fields.** Each case names its first missing
obligation without the premises of `M`.

- **With an ordinary part, an `X` field, Blob leaves or Blob root
  fields.** With the premises of `M`, of `MX` of LLP 0157 B1, of `MB`
  and its variants of LLP 0158, or of `MRF` of LLP 0159 B19, such a
  root is in `D`, and B8, B16 and B17 cover it. B19 adds nothing to
  that. Under the premises of LLP 0156 B1 alone the first missing
  obligation is L1 for the pinned build: the bridge of LLP 0156 B2
  covers only the walks of the class of its B1, not the walks of the
  ordinary part, and every other mixed input stays a ledger-off result
  until a bridge covers it (LLP 0156 B10). LLP 0156 B12, item 6 of LLP 0157 B1 and item 7 of
  LLP 0158 B1 take the execution premise of LLP 0156 B12 for these
  bridges.
- **The form `R0` with `k ≥ 2`.** A field `h` with `null` is another
  root field, so the root is outside LLP 0156 B1. With the premises of
  `M` it is `M` with that ordinary part. Without them the first
  missing obligation is L1: the composition with field `h` does not
  carry over to `k ≥ 2` (LLP 0156 B9).
- **Hints in a field.** Outside LLP 0156 B1 item 3. LLP 0156 B13
  gives the inventory of the hint queue for its class `KH`: admitted
  calls before the first suspension of each generator, one key set in
  field order, no ID, pending unit or regular row, priority under the
  premises of LLP 0143 B5, the re-split of LLP 0143 B6 with an empty
  successor that can belong to another handle, and, with the hint rows
  erased, the outcome of each call of the base input. B19 does not
  carry `KH`. B20 proposes a comparison for it to the container, with `RJ-H` of B11 for
  these rows and the joint slice transfer `ST-J` over that re-split,
  under HD, HN, CD, HL and HE. Neither B19 nor B20 claims that the
  host effects of the hints are equal.
- **Rejection, shared or aliased identities across fields, first-seen
  objects in yields and several readers of one handle.** As in
  LLP 0156 B10 and B18: L1.
- **`k = 1`.** B11–B13 and B18.
- **Other renderers and reads, the development profile.** L2–L6, as
  in B10.

### B20: Joint roots with hints before the first suspension

Prose-only. B19 proposes a comparison for the hint-free joint roots `SJ`. This
section proposes a container comparison for `KH` of LLP 0156 B13 under
a direct program of `ΠL` or `ΠN`. It describes the joint slice transfer
that B19 names as missing, over the re-split of LLP 0156 B13 step 7.
It uses no membership in `D`, and it does not use LLPs 0134, 0159 or
0161, or LLP 0156 B10 and B12. No model result is a premise: not the
model of LLP 0156 B8, LLP 0143 B8, the re-split model of LLP 0143 B6
or the cut reachability of LLP 0148 B6.

**Inputs `SJH`.** An input of `SJH` is an input `RH` of `KH` whose
base input `R` is in `SJ`. Take the premises of `SJ` in B19,
KH1–KH5 of LLP 0156 B13, HD, HN, CD, HL and HE of B11, and SIR of
B21 for the run of `RH`. The profile of LLP 0156 B1 item 5 holds, so the client is made without
`unstable_allowPartialStream`, and there is no tee and no reader
context. A **direct program** of `SJH` is a direct program of `SJ`
(B19) for the same fields. It takes P1–P7 of LLP 0155 B1 and the
fixed lists of B16 in place of P8, and for `ΠN` H1–H3 for each path-N
registration and `FA` for each loop. The direct program with no node
other than `f0` is `Π` of B1 for these fields.

**The server inventory.** B20 takes these from LLP 0156 B13 under KH1–KH5
and does not prove them again.

1. Every hint call runs in the root task, and the hint rows are
   `Hcert` of the joined program in field order (steps 1 and 2).
2. The hints add no ID, pending unit, task, dedupe entry or regular
   row. The regular word `w0` of a completed run is a word of the base
   input `R` with the facts of LLP 0156 B3–B5 (steps 3 and 7). The proposed slice transfer uses B19 server facts 1, 2, 4, 5 and 6 as obligations for `w0`, and fact 3 as an obligation for its regular rows. The general row correspondence remains open.
3. Each hint row is a whole row with an empty ID field and the tag
   `H`, outside every text or binary pair, and it starts and ends in
   the empty row state of the client (step 4).
4. EOF follows every hint row and every regular row (step 5). The
   proposed flag transfer uses LLP 0156 B2 (step 6).
5. The re-split of LLP 0143 B6, read for every empty length row with
   the successor of LLP 0156 B13 step 7, is a partition of `w0`. In
   each slice the client completes the same regular rows in the same
   order as in the run of `RH` (step 7).

B20 does not need the priority premises of LLP 0143 B5. Without them
a hint row can fall between any two regular rows of any handles.

**The hint rows on the client.** These facts read no step of the
program.

1. **`RJ-H` and `RL`.** `RJ-H` of B11 uses only admission D, the hint
   codes and the client path. By KH3 no hint string begins with `$`,
   and the profile has no tee. So under HD, HN and CD the code that a
   hint row of `RH` runs inside a client step renders, commits and
   schedules nothing, queues no microtask, reads, writes and registers
   on no chunk, calls neither the client nor the program, writes no
   node of the container and returns normally (`RJ-H` items 1–4).
   Under HL the later React listeners of the new elements are inert
   (`RL`), and HE covers the later host code.
2. **No controller state.** A hint row has no ID that the client
   reads (server inventory item 3), and it reaches no controller. So
   it changes no buffer, `closed` latch, write index or read index of
   any of the `k` handles (LLP 0156 B13 step 4).
3. **No nesting and no job.** Items 1 and 2 of the hint inputs of B18
   read only the hint path, the client and `EL`, not the number of
   handles. So a hint dispatch runs no node, no node dispatches a
   row, a hint dispatch and a J1, J2 or React job do not nest, and the
   hint path adds no job to the queue of H3. No code of `PB` or of the
   program registers on `_p`.
4. **Ledger step.** A hint row has the tag `H`, which is not a ledger
   tag, and by KH3 no hint string is `$y`. So no hint row reaches
   `getResponseLedgers`, and the EOF ledger step of B11 finds
   `_ledgers` `null` (LLP 0156 B13 step 6).

**The consumer premise.** KH5 and LLP 0143 B1 and B6 ask for a
consumer program that is fixed before the schedule and does not depend
on host hint effects. A direct program is fixed before the schedule,
and the list of each node depends on no read. So no list depends on a
host hint effect. This is the hint clause of P8 for each node, as in
item 3 of the hint inputs of B18. Which node makes call `(i, m)` can
depend on the schedule (Later ordinals in B19). The induction below
compares two runs with the same paired sequence, so it does not need
that node to be fixed. B20 claims no whole-program P8 for `RH`.

**Program state.** The program state of a run at a step boundary has
these parts, for all `k` handles together:

- the response: the chunk table, chunk 0 and its list, and every chunk
  and slot state, the definition and binary chunks of each handle
  included. The state compares a binary value as B21 does
  (correspondence of objects): by its constructor and by its length
  and bytes at the completion of its row, because its buffer and its
  offset depend on the byte partition;
- for each handle `i`, its controller: the buffer of cells, the
  `closed` latch, the write index, and the read index of `it_i`;
- the root bindings: `v`, each `it_i = v.fi`, and the bindings of each
  node, which are the handles, readers and chunks of its ancestors;
- the set of nodes that have run, with, for each async function, the
  segment that it has reached and its pending `await`: the chunk that
  it awaits, and whether its J1, its resolve call or its J2 is still
  to come;
- for each loop, its handle `i`, its step `j` and the pending `await`
  of that step;
- the React state that a render or a commit of `PB` reads, with the
  two mutation context variables of B11 left out, as in B21;
- the **projected queue**: the J1, the J2 and the React jobs that are
  queued, in their order, with no extra host task of the hints.

The **paired sequence** of a run is that of item 7 of the hint inputs
of B18: its slices, its J1 and J2, with the path-D nodes that a J2
grants, and its React jobs, in their order. Each React job is paired
with the host clock values that it reads through the Scheduler. The `load` and `error`
tasks of the elements that the hints insert, and the host code that HE
names, are **extra entries** of the host queue. They are not in the
paired sequence.

**Proposed `ST-J` comparison (joint slice transfer).** Take a completed run of an
input `RH` of `SJH` under a direct program, and the re-split of its
accepted bytes (server inventory item 5), with slices `1..q`. Run the
client and the program on the re-split with the jobs of the paired
sequence of the run of `RH` placed between the same two slices. The proposed comparison checks equal program state after each
slice and job. It would match ordered completions, listeners,
grants, settlements and queued jobs per slice, and calls,
registrations and grants per job.

*Explanation.* By induction over the paired sequence.

1. **Base.** Before slice 1 the program has made only `then(f0)` on
   chunk 0 in both runs, no row has completed and no job is queued. A
   flush before the root task writes no byte (LLP 0156 B13 step 5).
2. **A slice.** Inside a slice the client changes the response or a
   controller only when a row completes. A regular row acts on the
   state that it finds by its ID, tag and bytes. Under SIR a regular
   completion in the run of `RH` reads the bytes of its row of `w0`,
   and a slice of the re-split is a fresh array that no code writes,
   detaches or transfers (B21), so both runs read the same bytes for
   each row. A start row `si:x`
   makes the controller of handle `i`, the root row parses chunk 0, a
   row at `si` reaches only the controller of handle `i`, and a
   definition or binary row writes only its own chunk (LLP 0156 B6,
   server fact 4). The listener calls of a completion run in that
   completion. A path-D node that runs there has a fixed list, and the
   handles, readers and chunks that it reaches are bindings, which the
   induction carries. A call on `it_j` from a node that a fill of
   handle `i` wakes changes only the read index and cells of
   controller `j`, which are in the program state (cross-handle call
   of B19 step 3), or makes a fast-path chunk that only that call
   returns. A first segment that runs there can end with an
   `await` or start a loop, which queues one J1, and a completion can
   call the resolve function of a J1 that has run, which queues one J2
   (item 6 of the hint inputs of B18). So with the same program state
   before the completion, a completion makes the same calls,
   registrations and grants and queues the same jobs in the same
   order. The same regular rows complete in the same order in the
   slice (server inventory item 5). A hint row between two regular
   completions changes no part of the program state and queues no job
   (hint row items 1–3). The parser row state can differ between the
   splits. Only the parse of the next bytes reads it, and item 4 of
   the re-split covers that parse. No node, job, listener or React
   code reads it.
3. **Empty length rows across handles.** Let `E` be an empty text
   item of handle `i` or an empty binary definition of handle `i`.
   `E` completes at the first byte after its header, before that byte
   is parsed (LLP 0156 B13 step 7). In the run of `RH` that byte can
   be a hint byte `x` in slice `s`. In the re-split the next retained
   byte is the first regular byte after `x` in slice `s`, or else the
   first byte `b` of the regular row after `E`, moved to the end of
   slice `s`. That row exists (successor existence of LLP 0156 B13
   step 7) and can be a row of another handle `j`, or another empty
   row. In both splits `E` completes in slice `s`, and no regular row
   completes between `x` and that retained byte in the run of `RH`.
   So the fill or write of `E`, and the listener calls, grants and
   jobs that it causes, are in slice `s` in both runs, at the same
   place among the regular completions. The move of `b` changes only
   the parser row state between slices `s` and `s2`, where `s2` is
   the slice of `b` in the run of `RH`: `b` is never the last byte of
   its row, so that row completes in the same slice in both splits.
   So the controller of handle `j` and its listeners see that row at
   the same place. A slice-wise deletion of the hint bytes would not
   keep this: a job between slices `s` and `s + 1` could see the fill
   of `E` in one run and not in the other (LLP 0143 B6). An empty
   slice parses nothing, so the jobs on its two sides keep their
   order.
4. **A job.** By `EL` each J1, J2 and React job starts outside every
   data callback, so it falls between two slices, and it runs to its
   end with no slice inside it. With the same program state, and for
   a React job the same clock values, it reads the same chunks and
   cells, and it makes the same calls, registrations and grants. J1 is queued by an `await` in a segment
   or a loop step, J2 by a resolve call in a completion or in a J1,
   and the React jobs by the `render` of `f0` and by `onResolution`
   and `settle` in completions. By hint row item 3 the hint path
   queues none of them. H3 runs the promise jobs in FIFO order, and B8
   takes any order of the React jobs. The proposed check would match the paired sequence of `RH` to one
   schedule of the re-split.
5. **Extra entries.** By `EL` each extra entry starts outside every
   slice and every job. Its React code is the listener code of `RL`,
   which writes only `return_targetInst`, `isInsideEventHandler`, the
   bits of `state.loading`, the pending-load mark, the state of `_p`
   and a new empty queue. It calls no code of the program or of the
   client, schedules no React work and queues no job. HE covers its
   host code. So an extra entry changes no part of the program state
   and nothing that a React render or commit of `PB` reads, and the
   induction does not visit it.

**Site delivery and service.** LLP 0160 B1 item 2 names the handles of
the root of LLP 0156 B1, not of `RH`. B20 does not widen LLP 0160. The
client run of the re-split reads only `w0`, which is a word of the
base input `R` (server inventory item 2), and then EOF. SV for `RH` is
LLP 0156 B7 with B13 step 5 for close: in a completed run every row
reaches the client, and EOF follows every row. So the client run of
the re-split is a completed client run of a word of `R`, and the proposed site check uses LLP 0160 B3, B5 and B6 via B1 item 2
under P1–P5, NS, SV, IN and H1–H3. `ST-J` would compare the grants
with the run of `RH`.
The service of LLP 0156 B7 and LLP 0141 is a premise on completion.
B20 describes no liveness and no service step from a model.

**Erasure.** The proposed `ST-J` comparison would match program state in `RH`
and the client re-split after each paired slice or job. B19 steps 1–10 read only the server facts of
the word, the client and the program, and by server fact 5 the row
sequence is the candidate correspondence across byte partitions. The proposed re-split transfer uses B19 steps 1–10 for the client run and would match its root acquisition and delivery, outcomes for calls `(i, m)` with `Ni` calls on `it_i`, fixed capture, site delivery, `EX` and L3 with the corresponding observations of `RH`. The proposed `RJ` transfer uses `RJ-H` for hint rows in place of
B19 step 8. The hint rows add no entry to the chunk table, so the EOF sweep
finds the table of B19 step 10, and its ledger step does nothing (hint
row item 4).

**Proposed claim.** The B5–B8 transfer to establish concerns `SJH` with a direct program of `ΠL` or `ΠN`
and `≈J` of B19, for the container only, under HD, HN, CD, HL, HE and
SIR in addition to the premises above. Take an input of `SJH`, a direct
program, code of `PB` with `T`, and two schedules that complete and
satisfy `RS`. The proposed comparison requires equality of the two sampled host observations of the container.

*Explanation.* The proposed root, L1–L3, site delivery, `RJ` and `EX` comparisons
use `ST-J`, the erasure scheme and the B19 steps. B5 would use
`≈J` and the row of `C` from B19 step 6. B6 and B7 would use one
`render` in `f0`. Equal sampled host observations would require the proposed B8 transfer. The hint writes are outside the container (`RJ-H`
item 3), the mutation tracking of the hint path changes no read of a
render or a commit, the later React listeners are inert (`RL`), and
HE covers the later host code.

**What B20 does not claim.** The claim compares the container only.
The head of the document, the hint elements, the time of each
dispatch against the rows and the other host effects of the hints can
differ between two runs. The proposed dispatch correspondence requires `Hcert` for completed runs (LLP 0156 B13 step 9), and its position against the
regular rows is fixed only under a premise of LLP 0156 B13 step 5.
B20 does not claim that the runs of `RH` and of `R` reach the same
states or schedules, that a writable produces the re-split, or that a
run of `R` with the same host write results exists (Erasure is not
replay in LLP 0143 B6). The parser row state and the host write
results are not preserved. Completion is a premise, and B20 describes no
liveness. As in B19, the ordinals at a node other than `f0` can depend
on the schedule, so B20 claims no equality there. This LLP does not
decide whether Q61 or INV-WIRE includes host hint effects.

**Limits.** Each names its first missing obligation.

- **Hints after a suspension, malformed calls and `$` strings.** As in
  the limits of LLP 0156 B13: P-ALS of LLP 0144 B6, or the open
  premise of LLP 0142 B9 for `RJ-H` item 2.
- **Hints in other joint roots.** LLP 0156 B14 gives the hint
  inventory, the relaxed ledger bridge, the re-split and the
  observation for the mixed roots `MH`, `MXH` and `MBH`. `ST-J` covers
  only the `k` controllers of `SJ`. B21 proposes a comparison for `MH` with the slice
  transfer `ST-M`, which adds the chunks of the ordinary part, the
  import rows and the route through `D` of B8 with hint rows. B22 proposes a comparison for `MXH` with `ST-X`, and B23 proposes a comparison for `MBH` with `ST-B`. Blob
  root fields, the variants of LLP 0158 B12–B14 and a
  field `h` beside the handles: the hint inventory (limits of
  LLP 0156 B14).
- **Other dispatchers and hosts.** `RJ` when HD, HN, CD, HL or HE
  fails, as in the exclusions of B11.
- **Rejection, aliases and several readers.** L1, as in B19.
- **Programs outside `ΠN`, other renderers and reads, the development
  profile.** As at the end of B19.

### B21: Mixed roots `MH` with hints before the first suspension

Prose-only. B20 proposes a comparison for `KH`, which has no ordinary part. This
section proposes a container comparison for `MH` of LLP 0156 B14: the
mixed input `M` of LLP 0156 B10, with an ordinary part beside `k ≥ 1`
successful single-shot handles and with no `X` field and no Blob,
whose generators make admitted hint calls before they first suspend.
It describes the slice transfer that the limits of B20 name as missing,
for the program state of `MH`, over the re-split of LLP 0156 B14
step 6. It then reads the route through `D` of B8, B16 and B17 for the
client run of that re-split. B22 proposes a comparison for `MXH`, and B23 proposes a comparison for
`MBH`. No model result is a premise: not the model of LLP 0156 B8, LLP 0143 B8,
the re-split model of LLP 0143 B6 or the cut reachability of
LLP 0148 B6.

**Inputs.** An input `BH` of `MH` has a base input `B` of `M`
(LLP 0156 B14). Take these premises:

- the premises of `M`: those of LLP 0134 with items 1–3 of LLP 0156
  B10, the bound `AM` among them, and the premise of no authored
  ledger use of LLP 0156 B12 with the first and third items of its
  execution premise and its host premise;
- EH of LLP 0156 B14 in place of the second item of that execution
  premise, and KH1–KH5 as LLP 0156 B14 reads them;
- the family premises of B1 for `B`: P1–P5 of LLP 0155 B1 for each
  handle, NS, SV, IN and H1–H3 of LLP 0160 B1 and A1–A7 of LLP 0161
  B1, which B21 reads for the client run of the re-split below;
- **SIR, stable receipt.** For each input chunk that the client gets,
  from that time until the completion of the last row that has a byte
  in it, no code writes a byte of its buffer, detaches that buffer or
  transfers it. The hinted carries `SRH`, `SUH` and `SWH` of
  B11–B13, their direct carries in B18 and `SJH` of B20 take the same
  premise for their runs with hint rows;
- HD, HN, CD, HL and HE of B11.

The profile is that of B1: the production clients and the pinned
build with the ledger flag on. The client is made without
`unstable_allowPartialStream`, and there is no tee and no reader
context. A **program** of `MH` is a program of `Π`, `ΠL` or `ΠN` for
`B` (B1, B16, B17), with H1–H3 for each path-N registration and `FA`
for each loop of `ΠN`. Its calls are the call program of KH5. With
the premises of `M`, `B` is an input of `MRF` of LLP 0159 B19 with
zero new fields, so `B` is in `D` (B1).

**Actual `MH` and erased `M`.** B21 keeps these apart.

1. **`BH` is not claimed to be in `D`.** The generators of `BH` make
   hint calls under the request. The second item of the execution
   premise of LLP 0156 B12 forbids them, and B1 puts `B` in `D` only
   with that premise, through the bridges of LLP 0156 B12 and
   LLP 0159 B9. So B21 reads no claim of LLP 0156 B10 and B12, of
   LLPs 0159–0161, or of B8, B16 and B17 directly for the run of
   `BH`, and it does not assume that the premise of LLP 0156 B12
   holds for that run.
2. **The server facts of the run of `BH`.** They come from LLP 0156
   B14 only, under EH and its relaxed bridge (B14 step 2). That
   section describes them for `BH`.
3. **The erased object.** It is the word `w0` of a completed run of
   `BH` and the client run of its re-split (LLP 0156 B14 step 6). B21
   does not claim that a run of `B` produces `w0` or the re-split,
   that the runs of `BH` and of `B` reach the same states or
   schedules, or that a run of `B` has the same host write results
   (Erasure is not replay in LLP 0143 B6).
4. **The client lemmas.** The route through `D` uses client lemmas.
   B21 reads them for the client run of the re-split, which has no
   hint row, and carries them to the run of `BH` only through `ST-M`
   below.

**Proposed server inventory.** B21 uses these LLP 0156 B14
conditions under EH as obligations for the re-split.

1. Every hint call runs in the root task, with `currentRequest` set.
   The hint rows are `Hcert` of the joined program, in the walk order
   of the iterator fields (steps 1–3).
2. The proposed flag transfer for `BH` adds the hint key set to J5.
   It would check equal queued rows, no ledger tag and no model
   string `$y` (step 2).
3. The hints add no ID, pending unit, task, dedupe or symbol entry,
   import row or regular row. Each later job of `BH` pushes the import
   and regular rows of the same job of `B`, with the IDs and units
   that the counters give at its start. The proposed check would carry the base outcomes of LLP 0156
   B3–B5 and B10 to `BH` (step 3).
4. The accepted bytes are whole rows. Each hint row has an empty ID
   field and the tag `H`, starts in the empty row state of the
   client, and is outside every text or binary pair. Each import row
   and each regular row has a hex ID and a colon before its tag or
   payload (step 4).
5. EOF follows every row. When the response closes, every handle has
   written its `C` and every Promise task is done. The error loop is
   empty (step 5).
6. The word `w0`, the import rows and the regular rows in push order,
   each once and merged at the cuts of the run, has the certificate
   of `B`. The re-split of LLP 0156 B14 step 6 is a partition of `w0`.
   The proposed check requires each slice to complete the same import
   and regular rows in the same order as in the run of `BH`. The row after an
   empty length row is the next row of `w0`. The existence of that row is an obligation. It can
   be an import row, a row of the ordinary part, a row of any handle
   or another empty row, and its first byte is never the last byte of
   its row (step 6).
7. The proposed comparison assigns completed runs of `BH` the certified observation of `B`,
   under its call program, and service is that of the base with
   step 5 for close (step 7). The proposed dispatch comparison uses `Hcert` (step 8).

B21 does not need the priority premises of LLP 0156 B14 step 5.
Without them a hint row can fall between any two import or regular
rows.

**Import rows.** `M` admits registry symbols in the ordinary part
(LLP 0156 B10), with one import row for each registry key
(LLP 0134 B8). So an input of `MH` can have import rows, and an input
with no registry symbol has none. An import row is the row that
`emitSymbolChunk` queues
(`Source packages/react-server/src/ReactFlightServer.js:6203@f732f2ad70f3`),
the reference row that `encodeReferenceRow` returns at line 4105 of
that file
(`Source packages/react-server/src/ReactFlightServer.js:4103@f732f2ad70f3`).
On the client it is a model row whose JSON is a string, so its chunk is
in the domain of LLP 0161 B1. Its fill makes or fills the chunk at its
ID, and its parse revives the symbol (LLP 0133) with no readiness edge,
so it never waits. A row that uses the symbol has a readiness edge to
that chunk. If it is parsed first, it waits, and the import row wakes
it (LLP 0159 B6). So an import row acts on the client as a model row
of the ordinary part. It is never a hint row, and no hint byte falls
inside it (server inventory item 4).

**The hint rows on the client.** These facts read no step of the
program.

1. **`RJ-H` and `RL`.** The proposed transfer uses item 1 of the hint rows of B20. `RJ-H` uses only admission D, the hint codes and the client
   path, and by KH3 no hint string begins with `$`.
2. **No chunk and no controller.** A hint row has no ID that the
   client reads. It reads, writes and registers on no chunk (`RJ-H`
   item 2, LLP 0156 B14 step 4). So it changes no chunk of the
   ordinary part (chunk 0, an outlined or Promise chunk, a collection
   list, a Date, symbol, text or binary chunk), no handler or
   reference, and no buffer, latch, write index or read index of a
   handle.
3. **No nesting and no job.** The proposed transfer uses item 3 of the hint rows of B20. Items 1 and 2 of the hint inputs of B18 read only the hint
   path, the client and `EL`, not the ordinary part.
4. **Ledger step.** A hint row has the tag `H`, which is not a ledger
   tag, and by KH3 no hint string is `$y`. With server inventory
   item 2 no row reaches `getResponseLedgers`, and the EOF ledger step
   of B11 finds `_ledgers` `null`.

**The consumer premise.** KH5 asks for a call program that is fixed
before any schedule and does not depend on host hint effects. A
program of `Π` is fixed, and the list of each node of `ΠL` and `ΠN`
depends on no read (B16). So no call or registration depends on a host
hint effect. Which node makes a call can depend on the schedule
(B16). The induction below compares two runs with the same paired
sequence, so it does not need that node to be fixed. B21 claims no
whole-program P8 for `BH`.

**Program state.** The program state of a run at a step boundary has
these parts:

- **The response.** The chunk table and each chunk in it, with its
  status, its value or recipe, its reason, and its resolve and reject
  arrays with their entries: program functions, the React entries
  `noop`, `onResolution` and `settle`, and references. This covers
  chunk 0, each chunk of the ordinary part (the outlined and Promise
  chunks, the collection lists, and the chunks of Dates, symbols and
  text and binary definitions) and the stream chunk of each handle.
- **Parses that wait and aliases.** Each handler of a parse that
  waits, with its count, value and chunk. Each reference, with its
  handler, parent, key, mapper and path. Each slot of a decoded object
  that a parse made, the placeholder slots of a waiting parse
  included. A reference across chunks is an entry of the arrays of its
  target. A same-row self reference is on an array only inside the
  parse of its chunk (LLP 0161 B11 S3), so it is in no state at a step
  boundary.
- **The controllers.** For each handle `i`, the buffer of cells, the
  `closed` latch, the write index and the read index of `it_i`.
- **The root callback and the program.** The registration `then(f0)`
  on chunk 0, whether `f0` has run, `v` and `C`; the bindings of each
  node; the set of nodes that have run, with the segment and pending
  `await` of each async function; and for each loop its handle, its
  step `j` and its pending `await`, as in B20.
- **React.** The React state that a render or a commit of `PB` reads:
  the root and its fibers, update queues, lanes and schedule, the
  tracked thenables, and the container. The two mutation context
  variables of B11 are not in it: the hint path can set
  `viewTransitionMutationContext`, and each commit sets both before it
  reads them (Mutation tracking in B11).
- **The projected queue.** The J1, the J2 and the React jobs that are
  queued, in their order, with no extra host task of the hints. The
  React jobs are the microtask of `ensureRootIsScheduled`, the
  Scheduler tasks and the reactions of the native promises that
  `settle` resolves (B3).

The **paired sequence** of a run is its slices, its J1 and J2, with
the path-D nodes that a J2 grants, its React jobs and EOF, in their
order. Each React job is paired with the host clock values that it
reads through the Scheduler. The `load` and `error` tasks of the
elements that the hints insert, and the host code that HE names, are
**extra entries** of the host queue, as in B20. They are not in the
paired sequence.

**Correspondence of objects.** Two runs make distinct objects. Pair
the objects that the same entry of the paired sequence makes, in the
order in which it makes them: chunks, handlers, references, decoded
values, iterators and result objects, and for each handle the
controller, its buffer and the iterable or iterator that its start
row installs at `si`. "The same program state" means
the same state under this pairing, with the identity relations among
the objects that the program and React hold. The induction below
carries this pairing. A binary value is a view whose buffer and
offset depend on the byte partition: the client reuses an aligned view
of the input chunk or copies the bytes
(`Source packages/react-client/src/ReactFlightClient.js:5484@f732f2ad70f3`).
An `ArrayBuffer` is always a copy (B37), and its offset is not
defined. So the state compares a binary value by its constructor and
by its length and bytes at the completion of its row. No step of the
induction and no declared read reads its buffer or its offset. Only
the typed-array reads of B36 and the reads of B37–B39 read its
length or its bytes after the row, in a React job. Under `TS` these are its
length and bytes at the completion of its row in the run of `BH`, and
in the client run of the re-split no code changes a slice (B36). The proposed comparison would check equal renders for jobs with
those reads.

**Stable receipt.** The client reads the bytes of a row from the
input chunks that hold it. A row that ends in the input chunk where it
starts is read in the call of `processBinaryChunk` that gets that
chunk
(`Source packages/react-client/src/ReactFlightClient.js:6285@f732f2ad70f3`).
A row that spans input chunks is kept as views of the earlier chunks
(`Source packages/react-client/src/ReactFlightClient.js:6325@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6339@f732f2ad70f3`),
and these views are read only at the completion of the row:
`mergeBuffer` copies them, or the string decoder reads them
(`Source packages/react-client/src/ReactFlightClient.js:5461@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:5992@f732f2ad70f3`).
So under SIR the client reads, at the completion of each row, the
bytes of that row of `w0`, in the run of `BH`. The client run of the
re-split reads slices that B21 defines from `w0`: they are fresh byte
arrays, and no code writes, detaches or transfers them. The proposed comparison would check equal bytes when each row
completes. After its completion a binary value
can still share the buffer of an input chunk: an `o` row with no
earlier view keeps a view of its input chunk
(`Source packages/react-client/src/ReactFlightClient.js:5880@f732f2ad70f3`),
and so does an aligned typed array or a `DataView`. SIR does not
cover that time. No step of the client, the program or the induction
reads such a value after its row. The typed-array reads of B36 and the
reads of B37–B39 do, and B36–B39 take `TS` for that time. B23 needs
more for the parts of a Blob (SI of B23).

**Proposed `ST-M` comparison (mixed slice transfer).** Take a completed run of an
input `BH` of `MH` under a program, and the re-split of its accepted
bytes (server inventory item 6), with slices `1..q`. Run the client
and the program on the re-split and then EOF, with the entries of the
paired sequence of the run of `BH` between the same two slices, each
React job with the same clock values, and EOF after the same entries.
The proposed comparison would check equal program state after each
slice, job and EOF. It compares the ordered completions, fills,
parses, reference fulfillments, listener calls, grants, settlements
and queued jobs per slice. It compares calls, parses, registrations
and grants per job.

*Explanation.* By induction over the paired sequence.

1. **Base.** Before slice 1 both runs have made the root of `RS`
   item 1 and the registration `then(f0)` on chunk 0 (B1 item 1).
   Chunk 0 is `PENDING` with `f0` on its array, and no other chunk
   exists. No row has completed and no job is queued. A flush before
   the root task writes no byte (LLP 0156 B14 step 5).
2. **A slice.** Inside a slice the client changes the program state
   only when a row completes. A row acts on the state that it finds,
   by its ID, its tag and its bytes:
   - a model row of the ordinary part, an import row included, makes
     or fills the chunk at its ID. With a resolve array the fill
     parses the row at once, and otherwise it keeps a recipe
     (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
     A parse revives the row in a fixed order
     (`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`),
     adds a reference on each target that is not `INITIALIZED`
     (`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`),
     and patches its same-row aliases in its completion (LLP 0161
     B11);
   - a text or binary definition writes only its own chunk, which has
     no array (LLP 0161 B1);
   - a start row and a row at `si` act as in B20 step 2. The root row
     is a model row of the first kind, at ID 0.

   When a chunk becomes `INITIALIZED`, the client dispatches its
   arrays in their order. Each reference fulfills its slot and can
   initialize the chunk of its handler, which then dispatches its own
   arrays (LLP 0161 B3 and B4). The proposed delivery check expects one call per program or React
   entry. These steps read only the program state and
   the bytes of the row. The program code that runs in a completion is
   `f0` at the root grant, in the fill form or at a wake of LLP 0159
   B6, with its fixed list and its one `render`, and the path-D nodes
   of B20 step 2. `render`, `onResolution` and `settle` change only
   the React state and queue only React jobs (`RJ`). A parse inside a
   `then` of a node is the parse of an iterator cell, which reads only
   the definitions of its handle (B19 step 9). With paired prior program state, the proposed check would match the
   completion’s fills, parses, fulfillments, calls, registrations,
   grants and ordered jobs. By server inventory item 6
   the same import and regular rows complete in the same order in the
   slice. A hint row between two completions changes no part of the
   program state and queues no job (hint row items 1–3). The parser
   row state can differ between the splits. Only the parse of the
   next bytes reads it, and item 4 of the re-split of LLP 0143 B6
   covers that parse. No node, job, listener or React code reads it.
3. **Empty length rows across owners.** Let `E` be an empty text or
   binary definition of the ordinary part, or an empty text item or
   empty binary definition of a handle. `E` completes at the first
   byte after its header, before that byte is parsed (LLP 0156 B14
   step 6). In the run of `BH` that byte can be a hint byte `x` in
   slice `s`. In the re-split the next retained byte is the first
   import or regular byte after `x` in slice `s`, or else the first
   byte `b` of the next row of `w0`, moved to the end of slice `s`. By
   server inventory item 6 that row exists, and it can be an import
   row, a row of the ordinary part, a row of another handle or
   another empty row. In both splits `E` completes in slice `s`, and
   no import or regular row completes between `x` and that retained
   byte in the run of `BH`. So the write of `E`, and the listener
   calls, grants and jobs that it causes, are in slice `s` in both
   runs, at the same place among the completions. A definition of the
   ordinary part has no array, so its write calls nothing. The move
   of `b` changes only the parser row state between slices `s` and
   `s2`, where `s2` is the slice of `b` in the run of `BH`. `b` is
   never the last byte of its row, so that row completes in the same
   slice in both splits, and the chunks, controllers and listeners
   that it reaches see it at the same place. An empty slice parses
   nothing, so the jobs on its two sides keep their order.
4. **A job.** By `EL` each J1, J2 and React job starts outside every
   data callback, so it falls between two slices, and it runs to its
   end with no slice inside it. J1 and J2 act as in B20 step 4. A
   React job reads the React and Scheduler state, host results,
   chunks and clock values. The proof obligation is to preserve the
   job's enablement, its host reads and scheduling decisions, the
   same renders and commits, registrations on corresponding chunks,
   any parses inside `then` (LLP 0161 B3), and the ordered jobs it
   queues. The clock values are paired inputs to this check. The hint
   path queues none of these jobs (hint row item 3). H3 services the
   promise jobs in FIFO order, so the proposed schedule must also
   respect that order. The general transfer still needs to show that
   each paired job is legal between those slices in the client
   re-split. B22–B29 and B31–B32 inherit this obligation through the
   slice transfers, as do the Date cases B47–B49.
5. **EOF.** In both runs EOF follows every row of `w0` (server
   inventory item 5) and comes after the same entries. A hint row
   after the last import or regular row changes no state (hint row
   item 2). So with the same program state the close of the client
   acts in the same way in both runs, and its ledger step does nothing
   (hint row item 4).
6. **Extra entries.** The candidate case is step 5 of the argument of `ST-J` in B20. An extra entry changes no part of the program state, and
   the induction does not visit it.

**The client run of the re-split.** It reads `w0` and then EOF, and it
has no hint row. The route through `D` uses these client lemmas:
LLP 0161 B3–B7 and B11 for the model chunks and the aliases, LLP 0159
B6 for the root forms, LLP 0160 B2–B7 for the iterator sites,
LLP 0155 B4–B7 and LLP 0156 B6 for the controllers, and LLP 0134 B5
for the decoded ordinary part. They read the server only through the
rows that the client gets: their IDs, tags, forms and order, one row
for each ID, the readiness DAG A1 from the rank induction of
LLP 0134 B8 and the model order of LLP 0107, and the projected word of
each handle (LLP 0156 B4). Server inventory items 3, 4 and 6 give
these facts for `w0`: its rows are the rows of the jobs of `B`, and
the certificate of `B` applies to it. They do not read the execution
premise of LLP 0156 B12. The other premises hold for this run:

- **A2.** `w0` has no error row (server inventory item 5). No Promise
  of `M` rejects, and each path of a reference names own data fields
  (LLP 0107). The response is not partial and not aborted, because
  EOF follows every row of `w0`.
- **A5 and SV.** In a completed run of `BH` every row reaches the
  client (server inventory items 5 and 7). So the client run of the
  re-split gets every row of `w0` and then EOF.
- **P1–P5.** As in B19 and B20, read for each handle through
  LLP 0156 B6.
- **A3, A4, A6, A7, NS, IN and H1–H3.** Premises on the client, the
  program and the host. B21 takes them.
- **The input-dependent step of `RJ`.** `w0` has no hint row, so the
  client calls no React DOM dispatcher.

**Check of the reads.** Each lemma above reads only rows of `w0`,
delivery and premises on the client, the program and the host:

- LLP 0161 B3–B7 and B11 read A1–A7. A1 is the rank induction of
  LLP 0134 B8 and the model order of LLP 0107, which the certificate
  of `w0` gives (server inventory item 6). In A5 the read, ping and
  batch service of LLP 0159 B8 and B19 is the service of the new work
  of `MRF`, and `B` has zero new fields, so it is vacuous here. The
  service of the base class enters only as the delivery of every row
  of `w0`, which A5 and SV above give.
- LLP 0159 B6 reads the start rows before the root (LLP 0156 B4) and
  the rank composition of LLP 0134 B8, which are facts of `w0` by
  server inventory items 3 and 6.
- LLP 0160 B2–B7, LLP 0155 B4–B7 and LLP 0156 B6 read the projected
  word of each handle (LLP 0156 B4), the rows at `si` and the calls of
  the program.
- LLP 0134 B5 reads the certificate of LLP 0134 B8 for the ordinary
  part.

None of them reads the execution premise of LLP 0156 B12, a ledger
premise, a host write result or a server state other than the rows.

The proposed transfer treats the client re-split as a completing
run of the candidate word of `B`. The lemma cases supply checks for
the LLP 0161 B5 root grant, registration delivery, call outcomes,
the parse forms and grant kinds for `EX` and the B4 write sites. This is the reading that B20 makes of LLP 0160 for `SJ`.

**The route through `D` for the run of `BH`.** The proposed `ST-M` relation compares `BH` and the client re-split
after each paired slice, job and EOF. The transfer would check:

1. **Root grant.** One `f0` call with `v` at a root grant in one of the forms of LLP 0159 B6 (LLP 0161 B5). No node registers on
   chunk 0 again (B16), and no segment awaits it (B17).
2. **Nodes and counts.** Lemmas N and O of B16 and Lemmas NN and S of
   B17 are proposed under these inputs. Their cases use the root grant, LLP 0160 B3, B5 and B6
   for each handle and the outcome law of LLP 0155 B5 for each handle,
   whose proposed correspondence depends on `ST-M`. The check would require one execution per node, fixed call counts
   per reader and fixed render input `C`.
3. **L1.** The proposed comparison uses the certified observation of `B` from Server inventory item 7 for completed runs of `BH`, with the outcome of each call
   by field and ordinal (LLP 0155 B5 for each handle, LLP 0156 B6).
   The proposed transfer uses the `EX` obligations of B3, B16 and B17: its steps read `RJ`, the call
   program, the site and outcome laws, and the parse forms, grant
   kinds and list lemmas, whose proposed correspondence depends on `ST-M`. A program function is
   an entry only of chunk 0 and of iterator sites (B1, B16), and
   React registers only on admitted chunks (B2 item 5), never on
   chunk 0. A list of a `$@` chunk can hold React entries and
   references, and the proposed list correspondence uses LLP 0161 B3–B5
   (LLP 0161 B2). Each React entry returns and acts on no Flight
   state, so the proposed array correspondence uses item 2 of `EX` in B16.
4. **L2.** The proposed check expects one call per React registration with
   the chunk value for `$@` (LLP 0161 B5), or with the result object
   for an iterator site (LLP 0160 B3, with B6 inside a
   callback). The proposed `RJ` check uses `RJ-H` for the hint rows.
5. **L3.** The proposed B4 check uses `WS`: the write sites are those that
   LLP 0161 B3–B6 and B11 and LLP 0160 B2–B4 trace. The hint path
   writes no slot of a decoded value of the response (`RJ-H` item 2).
   The program and the renderer write none, and React writes no field
   of a chunk (`RW`).
6. **EOF.** The hint rows add no entry to the chunk table, so the EOF
   sweep finds the table of the client run of the re-split, and its
   ledger step does nothing (hint row item 4).

**Proposed claim.** The B5–B8 transfer to establish concerns `MH` with a program of `Π`, `ΠL` or `ΠN`
and `≈` of B5 for the base input, for the container only, under HD,
HN, CD, HL and HE in addition to the premises above. Take an input
`BH` of `MH`, a program, code of `PB` with `T`, and two schedules that
complete and satisfy `RS`, with H1–H3 and `FA` for `ΠN`. The proposed comparison requires equality of the sampled host observations of the container.

*Explanation.* `ST-M`, the client run of the re-split and the route above supply cases for the proposed root grant, N, O, NN
and S, L1–L3, site and chunk delivery, `RJ` and `EX` checks. The proposed B5 transfer uses `≈` of `B`:
the declared reads read the root, the ordinary part with its aliases,
the Promise results and collections (LLP 0134 B5, LLP 0156 B10 and
B12 as LLP 0156 B14 step 7 carries them to `BH`), the outcomes of the
handles, and the row of `C` from Lemma O. The proposed B6 and B7 checks use one `render` in `f0`. Equal sampled host observations would require the proposed B8 transfer. The hint writes are outside the container (`RJ-H`
item 3), the mutation tracking of the hint path changes no read of a
render or a commit, the later React listeners are inert (`RL`), and HE
covers the later host code.

**What B21 does not claim.** The claim compares the container only.
The head of the document, the hint elements, the time of each
dispatch against the rows and the other host effects of the hints can
differ between two runs. The proposed dispatch correspondence requires `Hcert` for completed runs, and its position against the other rows is fixed only
under a premise of LLP 0156 B14 step 5. B21 does not claim that `BH`
is in `D`, that the runs of `BH` and of `B` reach the same states or
schedules, that a writable produces the re-split, or that a run of `B`
with the same host write results exists. The parser row state and the
host write results are not preserved. Completion is a premise, and
B21 describes no liveness. As in B16, the ordinals at a node other than
`f0` can depend on the schedule, so B21 claims no equality there. This
LLP does not decide whether Q61 or INV-WIRE includes host hint
effects.

**Limits.** Each names its first missing obligation.

- **`MXH`.** B22 proposes a comparison for it, with `ST-X` for the factory calls, the
  read index of each reader, and the designated and retained surplus
  cells that the readers share or the fast-path chunks.
- **`MBH`.** B23 proposes a comparison for it, with `ST-B` for the type and part
  definitions, the model at each `b` as a late ordinary writer, the
  holders and the deferred grants of LLP 0158 B6 and LLP 0160 B4. B24 proposes a comparison for the inputs of LLP 0158 B12–B14 and `MX1` with hints, from
  the hint inventory of LLP 0156 B15. B25 proposes a comparison for the inputs of
  `MRF` of LLP 0159 B19 with hints (`MRFH`).
- **Other hint sites, malformed calls, `$` strings and a field `h`.**
  As in the limits of LLP 0156 B14 and of B20.
- **Other dispatchers and hosts.** `RJ` when HD, HN, CD, HL or HE
  fails, as in the exclusions of B11.
- **Rejection, aliases across iterator outcomes, several readers of
  one handle and authored ledger use.** L1, as in LLP 0156 B10 and
  B14.
- **Programs outside `ΠN`, other renderers and reads, the development
  profile.** As in B10.

### B22: Mixed roots `MXH` with `X` readers and hints before the first suspension

Prose-only. B21 proposes a comparison for `MH`, which has no `X` field. This section
proposes a container comparison for `MXH` of LLP 0156 B14: the input
`MX` of LLP 0157 B1, with at least one `X` field beside another
admitted successful field, any finite number of readers on each `X`
field and no Blob, whose generators make admitted hint calls before
they first suspend. The limits of B21 name the first missing
obligation for `MXH`: `ST-M` for the program state of the `X` fields.
B22 describes it as the claim `ST-X`, and then reads the route through
`D` for the client run of the re-split, as B21 does. B23 proposes a comparison for
`MBH`. No model result is a premise: not the models of LLP 0156 B8,
LLP 0157 B9 or LLP 0143 B8, the re-split model of LLP 0143 B6 or the
cut reachability of LLP 0148 B6.

**Inputs.** An input `XH` of `MXH` has a base input `B` of `MX`
(LLP 0156 B14). Take these premises:

- the premises of `MX`: those of `M` that B21 lists, items 1–5 of
  LLP 0157 B1, and the bounds of LLP 0157 B4 for the combined demand
  of the readers of each `X` handle;
- the premise of no authored ledger use of LLP 0156 B12 as item 6 of
  LLP 0157 B1 applies it, also to the method function of each `Ii`,
  with the first and third items of its execution premise and its host
  premise, and EH of LLP 0156 B14 in place of the second item;
- KH1–KH5 as LLP 0156 B14 reads them. By KH2 and EH the method
  function of each `Ii` makes no hint. By KH5 the factory calls and
  the `next()` calls are those of LLP 0157 B1 item 5;
- the family premises of B1 for `B`: P1–P5 of LLP 0155 B1 for each
  handle, with P2 replaced by the reader structure of LLP 0157 B4 for
  an `X` handle, NS, SV, IN and H1–H3 of LLP 0160 B1 and A1–A7 of
  LLP 0161 B1, which B22 reads for the client run of the re-split;
- SIR of B21;
- HD, HN, CD, HL and HE of B11.

The profile, the client and the programs are those of B21, with `B` in
place of the base input of `MH`. So a program of `MXH` is a program of
`Π`, `ΠL` or `ΠN` for `B`. In `ΠL` and `ΠN` a factory call can come
from any node, and a call on a reader can come from a node other than
the node that made the reader (B16). A loop of `ΠN` is over a reader
that only the loop and `f0` call (B17). With the premises of
`MX`, `B` is an input of `MRF` of LLP 0159 B19 with zero new fields,
so `B` is in `D` (B1).

**Actual `MXH` and erased `MX`.** The proposed transfer uses items 1–4 of B21 with `XH` in
place of `BH`, `MX` in place of `M`, and LLP 0157 B8 added to the
bridges of item 1. So `XH` is not claimed to be in `D`, and the
server facts of the run of `XH` come from LLP 0156 B14 only. The
erased object is the word `w0` of a completed run of `XH` and the
client run of its re-split. That client run is a virtual run: B22
defines it from `w0` and EOF. It does not claim that a writable
produces the re-split, that a run of `B` produces `w0`, or that a run
of `B` has the same host write results. B22 reads the client lemmas
for this virtual run and carries them to the run of `XH` only through
`ST-X`.

**The server inventory.** The proposed transfer would check items 1–7 of B21’s server inventory
for `XH`, using LLP 0156 B14 for the `MX` cases. B22 uses the
numbers of B21 and reads these items as follows:

- **Item 1.** For an `X` field the root walk first calls the method
  of `Ii` once and then takes the steps of a single-shot field for
  `gi` (LLP 0157 B2, LLP 0156 B14 step 1). The method makes no hint.
  So the hint calls are still the joined program in walk order.
- **Item 2.** The bridge adds the steps of LLP 0157 B8 for the `X`
  fields (LLP 0156 B14 step 2).
- **Item 3.** The base facts include LLP 0157 B3: the start row of an
  `X` field is `si:X`, the rows at `si` are the items of `gi` and
  then `C`, and the bound `AM` holds. No reader and no call reaches
  the server (LLP 0157 B3). So the rows of `w0` do not depend on the
  factory calls, the `next()` calls or their steps.
- **Item 5.** When the response closes, every handle, each `X`
  handle included, has written its `C`.
- **Item 6.** The certificate of `w0` is that of LLP 0134 B8 with
  LLP 0157 B3. Each empty length row of an `X` handle has a later
  nonempty regular row (LLP 0157 B3), and the proposed comparison requires a successor in `w0`.
- **Item 7.** The certified observation of `B` is that of LLP 0157
  B5 and B7, with LLP 0156 B6 for the single-shot handles and
  LLP 0156 B10 with LLP 0134 B5 for the ordinary part. Service is
  LLP 0157 B6, with LLP 0156 B14 step 5 for close.

**Import rows and hint rows.** The paragraphs of B21 on import rows
and on the hint rows on the client give the proposed cases for `XH`. A hint row reads,
writes and registers on no chunk (LLP 0156 B14 step 4). So it changes
no `X` controller: no buffer, latch, write index, cell, reader or read
index. It makes no factory call and no `next()` call, and it runs no
function of the program (KH5).

**The `X` controllers on the client.** These are the facts of the
pinned client that `ST-X` reads. Each reads only the program state and
the bytes of the row.

1. **Start.** The row `si:X` calls `startAsyncIterable` with `false`
   (`Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`).
   The call makes one buffer, a `closed` latch that is false and a
   write index `0`
   (`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
   It passes the iterable, not an iterator, to `resolveStream`: the
   argument at line 4228 of that file takes the iterable when the
   flag is `false`
   (`Source packages/react-client/src/ReactFlightClient.js:4225@f732f2ad70f3`).
   `resolveStream` installs it at `si`
   (`Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`).
2. **Factory.** Each call of the method of the iterable makes a new
   reader with its own read index `0`
   (`Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`).
   It reads no cell and writes no field of the controller.
3. **`next()`.** A call of reader `ρ` with read index `dρ` returns
   cell `dρ` and increments `dρ` when `dρ` is below the buffer length
   `L`. When `dρ = L` and the latch is not set, it appends a new
   pending cell, returns it and increments `dρ`. When `dρ = L` and the
   latch is set, it returns a new `INITIALIZED` fast-path chunk with
   the result `{done: true, value: undefined}` and does not change
   `dρ`
   (`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
   So the result of a call depends only on `dρ`, `L`, the latch and
   the cells.
4. **Fill.** An item at `si` writes cell `w` in place when `w < L`,
   and then increments `w`. When `w = L` it appends an initialized
   cell for a text item or a recipe cell for a model item
   (`Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:4135@f732f2ad70f3`).
   Each in-place step is conditional:
   - A text item writes `INITIALIZED` and the result object, and it
     calls the wake only when the resolve list of the cell is not
     `null`.
   - A model item, the terminal of `close` and each surplus cell of
     the close loop go through `resolveModelChunk`
     (`Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`).
     It writes in place only when the cell is `PENDING` or
     `PENDING_WEAK`, and otherwise it passes the row to
     `enqueueModel` of the `reason` of the cell
     (`Source packages/react-client/src/ReactFlightClient.js:1019@f732f2ad70f3`).
     A cell at index `w` or above is `PENDING`: `next()` made it with
     `createPendingChunk`
     (`Source packages/react-client/src/ReactFlightClient.js:4216@f732f2ad70f3`),
     and only a fill or `close` writes a cell, at index `w` before it
     increments `w`. So the write is in place. Only `getWeakChunk`
     makes the status `PENDING_WEAK`, for a `$w` string, and it puts
     that chunk in the chunk table
     (`Source packages/react-client/src/ReactFlightClient.js:3096@f732f2ad70f3`,
     `Source packages/react-client/src/ReactFlightClient.js:1996@f732f2ad70f3`).
     A cell is in the buffer, not in the table (LLP 0160 B2, L2), so
     no cell is `PENDING_WEAK`. That arm of the test is unreachable for
     a cell, and so is the pass to `enqueueModel`.
   - `resolveModelChunk` parses the cell at once only when its resolve
     list is not `null`
     (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
     Otherwise the cell keeps the recipe, and the first `then` on it
     parses it, in the late form of LLP 0160 B4.

   Whether the resolve list of a cell is `null` is part of the
   program state. The state during the wake is the wake transient of
   LLP 0157 B4. If a parse at once ends `BLOCKED`, the wake attaches
   the listeners again and calls no function of the program
   (`Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`),
   and the fill increments `w` with the cell still blocked (LLP 0157
   B4, wake transient). In `MXH` no parse ends `BLOCKED`: a cell with
   no Blob leaf reads only definitions that are installed before it
   (LLP 0160 B4). B23 treats the blocked fill of `MBH`.
5. **Close.** The row `si:C` sets the latch, writes or appends cell
   `n` with the terminal and increments `w`. Then it resolves each
   reserved surplus cell with done and `"$undefined"`, and it
   increments `w` before each one
   (`Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:4176@f732f2ad70f3`).
   So `LC = max(t, maxρ mρ)`, with the counts at the latch (latch
   lemma of LLP 0157 B4).
6. **Reentry.** Row dispatch is not reentrant. A call from a listener
   that a fill or the close loop wakes is an ordinary call of its
   reader at that point (reentrant calls of LLP 0157 B4).

**Program state.** The program state of B21, with the correspondence
of objects of B21, and these parts for each `X` handle:

- **The controller.** The buffer of cells, the `closed` latch and the
  write index. Each cell is a chunk with its status, its value or
  recipe, its reason and its resolve and reject arrays with their
  entries: program functions and the React entries `noop`,
  `onResolution` and `settle`. A designated cell can hold entries for
  calls of several readers (relation 1 of LLP 0157 B5), and so can a
  retained surplus cell (relation 3).
- **The readers.** The readers that the factory calls made, each named
  as in B16, with its read index `dρ` and its count of calls `mρ`, and
  the bindings of the nodes that hold it.
- **The fast-path chunks.** Each fast-path chunk that a call returned,
  with its result object, and the bindings and positions of `C` that
  hold it.

Under the correspondence of objects, the state includes the identity
relations among the chunks and result objects that the program and
React hold: which positions of `C` and which bindings hold one shared
designated cell, one retained surplus cell or two fast-path chunks.

**Proposed `ST-X` comparison (slice transfer with `X` readers).** Take a completed
run of an input `XH` of `MXH` under a program, and the re-split of its
accepted bytes, with slices `1..q`. Run the client and the program on
the re-split and then EOF, under the paired sequence of the run of
`XH` as in `ST-M`. The proposed comparison would check equal program
state after each slice, job and EOF. It would compare ordered slice
completions, fills, parses, reference fulfillments, listeners,
factory and `next()` calls, reservations, latches, surplus
resolutions, grants, settlements and queued jobs, and the calls,
parses, registrations and grants of each paired job.

*Explanation.* By induction over the paired sequence. The proposed comparison uses `ST-M` with these additional `X` cases.

1. **Base.** Before slice 1 no controller and no reader exists.
2. **A slice.** The row `si:X` makes the controller of handle `i` by
   fact 1. An item or the `C` row at `si` reaches only that controller
   (LLP 0156 B6). It acts by facts 4 and 5 on the controller state and
   the bytes of the row, and it calls the entries of the arrays of a
   written cell in their order (L5 of LLP 0160 B2). A node that runs
   there makes the factory calls and `next()` calls of its fixed list.
   By facts 2 and 3 each call reads only `dρ`, `L`, the latch and the
   cells, which are in the program state. The proposed check would match cell returns or fresh fast-path
   chunks and changes to read index and length. A nested call
   inside the wake of a fill or of the close loop sees the wake
   transient of LLP 0157 B4: the written cell is cell `w` and `w` is
   not yet incremented, or, in the close loop, `w` is already past
   the surplus cell. That state is a function of the state before the
   completion and of the row. The proposed check would match nested calls across these cases: the written cell for a reader at `w`, a surplus cell
   that the loop has not reached, or, after the latch, a fast-path
   chunk. The proposed comparison would check equal latch steps, `LC`,
   retained surplus cells, and matching calls for each retained
   cell and fast-path chunk. A hint row changes
   none of this (paragraph above).
3. **Empty length rows.** The proposed transfer would use `ST-M` step 3 with `E`
   an empty text item or an empty binary definition of an `X` handle,
   with its successor from server inventory item 6. When a call
   reserved cell `w`, the fill of `E` writes that cell and wakes its
   listeners, and these calls are in slice `s` in both runs, at the
   same place among the completions.
4. **A job.** The proposed job comparison uses step 4 of `ST-M`. A node in a J2,
   and a loop step of `ΠN`, makes its factory calls and `next()` calls
   by facts 2 and 3, with the same results. React makes no factory
   call and no `next()` call and moves no read index (B3). A React
   `then` on a cell or on a fast-path chunk is a call of the eager or
   late kind of LLP 0160 B4, with the same effect for the same state.
5. **EOF.** Every `C` precedes EOF (server inventory item 5). So at
   EOF every `X` controller is latched in both runs. The client close
   has no partial stream, so it calls `reportGlobalError`
   (`Source packages/react-client/src/ReactFlightClient.js:6609@f732f2ad70f3`),
   whose sweep at line 1575 of that file visits each chunk of the
   table
   (`Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`).
   The stream chunk at `si` is `INITIALIZED` with the controller as its
   reason, so the sweep calls the `error` method of the controller
   (`Source packages/react-client/src/ReactFlightClient.js:1557@f732f2ad70f3`).
   That method returns at once after the latch
   (`Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`).
   The cells are in the buffer, not in the table, so the sweep
   discards no retained cell (LLP 0130 B5, LLP 0157 B6). A
   call after EOF reads the retained buffer under the closed lemma of
   LLP 0157 B4, by fact 3, in the same way in both runs.
6. **Extra entries.** As in step 6 of the argument of `ST-M`.

The proposed comparison would check the retained-cell versus
fast-path choice (LLP 0157 B5 relation 3) in `XH` and the client
re-split under the same paired sequence. It can
differ between two runs of `XH`. B22 compares two runs of `XH` only
through `≈` of B5, which leaves relation 3 and the wrapper shape out
(Claim below).

**The client run of the re-split.** The proposed transfer uses B21 for `XH` with these client lemmas added for the `X` handles: LLP 0157 B4
(the open, latch and closed lemmas, the wake transient, the site law
and the reentrant calls), LLP 0157 B5 (the outcome law and the
identity relations), LLP 0157 B6 with LLP 0130 B4 and B5 (service, the
one stored result of a cell and the retained cells after EOF), and
LLP 0160 B1 item 3 with B2–B7 for the site delivery on each `X`
handle. The proposed read comparison uses the following cases of B21:

- LLP 0157 B4 reads the pinned client, the rows at `si` in the order
  of the items and then `C` (LLP 0156 B4 with LLP 0157 B3), the call
  program (LLP 0157 B1 item 5) and the bounds. Server inventory
  items 3 and 6 give the rows for `w0`, KH5 gives the call program,
  and the bounds are premises.
- LLP 0157 B5 reads B4 and the parse of each item and of the done
  JSON (LLP 0155 B5), which read only the bytes of the rows at `si`.
- LLP 0157 B6 and LLP 0130 B5 read FIFO delivery of every row and EOF
  after complete receipt, which A5 and SV of B21 give. The writer
  service of LLP 0126 B4 and LLP 0110 that LLP 0157 B6 names acts on
  the client, on rows that are in `w0`.
- LLP 0160 B1 item 3 reads P1–P5 with the reader structure of
  LLP 0157 B4, NS, SV, IN and H1–H3, with SV as LLP 0157 B6.

None of them reads the execution premise of LLP 0156 B12, a ledger
premise, a host write result or a server state other than the rows.
The proposed transfer uses the candidate word of `B` for the
completing client re-split and would compare site and outcome laws,
identity, registration delivery on `X` and retained cells after EOF.

**The route through `D` for the run of `XH`.** The proposed `ST-X` transfer compares `XH` and the client re-split
after each paired slice, job and EOF. It uses items 1–6 of B21
with these additions:

1. **Nodes and counts.** Lemma N reads LLP 0160 B3 with B6 for a
   registration on an `X` site, through LLP 0160 B1 item 3. For a reader made by `f0`, the proposed Lemma O check would match
   the `m`-th call of `f0` to ordinal `m` and that ordinal’s chunk in
   `C`. For a loop of `ΠN` over an `X`
   field, the loop makes one factory call (B17), which fact 2 covers,
   and Lemma S of B17 reads the outcome law of LLP 0157 B5, with `M`
   the number of items of the handle, so `M + 1 = t`.
2. **L1.** The proposed comparison uses the certified observation of `B` from Server inventory item 7 for completed runs of `XH`, with the outcome of each call
   by field, reader and ordinal (LLP 0157 B5). The proposed transfer uses the `EX` obligations of B3, B16 and B17. Its call step reads the site law of LLP 0157 B4 with the
   wake transient for a call inside a wake. Its shared-array step
   reads a designated cell or a retained surplus cell that holds
   entries of several readers and React entries (item 2 of `EX` in
   B16). Their proposed correspondence depends on `ST-X`.
3. **L2.** The proposed check expects one React call on a shared designated
   cell with that cell’s result object
   (LLP 0160 B3, LLP 0130 B4). It expects the fast-path registration to get one call inside
   its `then` call (L1 of LLP 0160 B2).
4. **L3.** The write sites of the cells are those of LLP 0160 B2–B4.
   The proposed comparison requires one initialization of a shared
   designated cell and retention of its result (LLP 0130 B4). The hint path writes no slot (`RJ-H`
   item 2).
5. **Render capture.** The proposed capture check uses B16. A call of
   another node returns a chunk that is in `C` only when it shares a
   designated cell or a retained surplus cell with a call of `f0`.
   That chunk is admitted through `C`, so the later call adds no chunk
   to the reads. The other chunks of later calls are not admitted
   chunks (B2 item 5).
6. **EOF.** Step 5 of `ST-X` and item 6 of the route of B21. The
   ledger step does nothing (hint row item 4 of B21).

**Proposed claim.** The B5–B8 transfer to establish concerns `MXH` with a program of `Π`, `ΠL` or `ΠN`
and `≈` of B5 for the base input, for the container only, under HD,
HN, CD, HL and HE in addition to the premises above. Take an input
`XH` of `MXH`, a program, code of `PB` with `T`, and two schedules
that complete and satisfy `RS`, with H1–H3 and `FA` for `ΠN`. The proposed comparison requires equality of the two sampled host observations of the container.

*Explanation.* `ST-X`, the client run of the re-split and the route above supply cases for the proposed root grant, N, O, NN
and S, L1–L3, site and chunk delivery, `RJ` and `EX` checks. The proposed B5 transfer uses `≈` of `B`:
the declared reads of B21, with the outcome of each call of an `X`
reader by its ordinal (LLP 0157 B5), as LLP 0156 B14 step 7 carries
them to `XH`. The paragraph on sharing and surplus wrappers of B15
explains the proposed comparison for each `X` handle: B5 leaves wrapper shape, wrapper identity
and relation 3 of LLP 0157 B5 out of `≈`, it declares no identity test
and no own-key read of a result object, and `r.done` and `r.value` are
congruent for both surplus shapes under IN. Each `use` position reads
its own chunk in every render (B7 item 2), also when another position
holds the same chunk. The proposed comparison of derived trees would permit differences
in the sharing of relation 3. This uses the statement of LLP 0157 B5 that the returned
chunks and the result wrappers are not named allocations, as it
stands, and adds no ruling. The proposed B6 and B7 checks use one `render` in `f0`. Equal sampled host observations would require the proposed B8 transfer. The
hint writes are outside the container (`RJ-H` item 3), the mutation
tracking of the hint path changes no read of a render or a commit, the
later React listeners are inert (`RL`), and HE covers the later host
code.

**What B22 does not claim.** The paragraph of B21 holds with `XH` in
place of `BH`. In addition, B22 does not claim that two runs of `XH`
give the same retained surplus cells, the same fast-path chunks or the
same wrapper shapes. If a ruling put the identity of a returned chunk
or wrapper, or the own `value` member of a wrapper, into the Q63
observation, the exact dependency of LLP 0157 B5 would apply, and the
claim would need to exclude programs in which two readers of one `X`
both make a call past `t`.

**Limits.** Each names its first missing obligation.

- **`MBH`.** B23 proposes a comparison for it, with `ST-B`, which adds the Blob chunks
  to `ST-X`. B24 proposes a comparison for the inputs of LLP 0158 B12–B14 with hints,
  and B25 proposes a comparison for `MRFH`.
- **One `X` as the only root field with hints.** `MX1` of LLP 0157
  B12 is not in `MXH`, because `MX` needs another field (LLP 0157 B1
  item 2). LLP 0156 B15 gives the hint inventory of `MX1H`, and B24 proposes a comparison for it with `ST-X` for one field. For the standalone roots of
  LLP 0130 with hints, see the limits of B24.
- **A hint in the method function of an `X` field and the other hint
  sites.** As in the limits of LLP 0156 B14.
- **Rejecting `X`, Ordinary Rejecting `X`, the Q64 input and the Q65
  pair.** L1, as in B10.
- **Identity and shape reads of chunks and result objects.** L4, as
  in B10.
- **The other limits of B21.**

### B23: Mixed roots `MBH` with Blob leaves and hints before the first suspension

Prose-only. B22 proposes a comparison for `MXH`, which has no Blob leaf. This section
proposes a container comparison for `MBH` of LLP 0156 B14: the input
`MB` of LLP 0158 B1, with `k ≥ 2` single-shot or `X` fields, an
ordinary part that can be empty and benign public Blob leaves in the
successful outcomes, whose generators make admitted hint calls before
they first suspend. The limits of B22 name the first missing
obligation for `MBH`: the slice transfer for the Blob chunks. B23
describes it as the claim `ST-B`, which adds to `ST-X` the type and part
definitions, the model at each Blob ID `b` as a late ordinary writer,
the holders that wait on it and the deferred grants of LLP 0158 B6 and
LLP 0160 B4. It then reads the route through `D` for the client run
of the re-split, as B21 and B22 do. No model result is a premise: not
the models of LLP 0156 B8, LLP 0157 B9 or LLP 0143 B8, the re-split
model of LLP 0143 B6 or the cut reachability of LLP 0148 B6.

**Inputs.** An input `BBH` of `MBH` has a base input `B` of `MB`
(LLP 0156 B14). Take these premises:

- the premises of `MB`: those of `MX` that B22 lists, with items 1–7
  of LLP 0158 B1 in place of item 2 of LLP 0157 B1 and of its
  exclusion of Blob leaves: at least two iterator fields, Blob leaves
  in yields and at most one in each return, BB, the identity of each
  leaf, HR, the bound `AB` with the length bounds of LLP 0128 B3, and
  the ledger premise of item 7;
- the premise of no authored ledger use of LLP 0156 B12 as item 6 of
  LLP 0157 B1 and item 7 of LLP 0158 B1 apply it, with the first and
  third items of its execution premise and its host premise, and EH
  of LLP 0156 B14 in place of the second item. By EH and LLP 0158 B1
  item 5 the host read code of each Blob makes no hint;
- KH1–KH5 as LLP 0156 B14 reads them;
- the family premises of B1 for `B`: P1–P5 of LLP 0155 B1 for each
  handle, with P2 replaced by the reader structure of LLP 0157 B4 for
  an `X` handle, NS, SV with the service of LLP 0158 B8, IN and H1–H3
  of LLP 0160 B1, and A1–A7 of LLP 0161 B1, which B23 reads for the
  client run of the re-split;
- **SI, stable input.** The stable delivery of LLP 0127 B3 and B5 and
  LLP 0128 B3 and B5, read as three parts: the client gets the bytes
  of the response in FIFO order; SIR of B21; and **SIP, stable parts**:
  for each part row of a Blob and each input chunk that holds a byte
  of that row, from the time the client gets the chunk until the
  construction of that Blob, no code writes a byte of the buffer of
  the chunk, detaches that buffer or transfers it. A run can construct
  no Blob for a part row: when no parse reaches the marker of `b`,
  for example when no call reaches the outcome that holds it, the
  model at `b` stays a recipe and `createBlob` never runs for it.
  Then the window of SIP has no end, and SIP holds those chunks for
  the rest of the run. No step of such a run reads the views of those
  part rows after their completion, so B23 uses SIP only in a run that
  constructs the Blob, and SIR covers the reads of the other runs;
- HD, HN, CD, HL and HE of B11.

The profile, the client and the programs are those of B22, with `B`
in place of the base input of `MXH`. LLP 0160 B1 item 4 takes each
handle of `B` with its Blob leaves. With the premises of `MB`, `B` is
an input of `MRF` of LLP 0159 B19 with zero new fields, so `B` is in
`D` (B1).

**Actual `MBH` and erased `MB`.** The proposed transfer uses items 1–4 of B21 with `BBH` in
place of `BH`, `MB` in place of `M`, and LLP 0157 B8 and LLP 0158 B9
added to the bridges of item 1. So `BBH` is not claimed to be in `D`,
and the server facts of the run of `BBH` come from LLP 0156 B14 only.
The erased object is the word `w0` of a completed run of `BBH` and the
client run of its re-split. As in B22 that client run is a virtual
run that B23 defines from `w0` and EOF. B23 does not claim that a
writable produces the re-split, that a run of `B` produces `w0`, or
that a run of `B` has the same host write results or the same host
read schedule. B23 reads the client lemmas for the virtual run and
carries them to the run of `BBH` only through `ST-B`.

**The server inventory.** The proposed server comparison uses B21 items 1–7 for `BBH` as
read in LLP 0156 B14 for `MB`, with the readings
of B22 for the `X` fields and these readings for the Blob work:

- **Item 1.** The Blob work starts only in item jobs and in outline
  retries of done jobs (LLP 0158 B2), not in the root task
  (LLP 0156 B14 step 1). So the hint calls are still the joined
  program in walk order.
- **Item 2.** The bridge adds the steps of LLP 0158 B9 (LLP 0156 B14
  step 2).
- **Item 3.** The base facts include LLP 0158 B2–B5: one Blob task
  with one ID and one pending unit for each leaf, and one retry that
  pushes the whole input block of the leaf: the optional type
  definition, the part definitions in reader order and the model at
  `b`. Each later job of `BBH`, a Blob read step and a Blob batch
  included, pushes the rows of the same job of `B`. No client call
  reaches the server, so the rows of `w0` do not depend on a call of
  the program or of React.
- **Item 5.** When the response closes, every Blob task is retried,
  so every input block is queued (LLP 0158 B5, LLP 0156 B14 step 5).
- **Item 6.** The certificate of `w0` uses the order facts O1–O4 of
  LLP 0158 B3. So an input block can come before or after any block
  of another owner, also after `C` of its own handle. An empty part
  definition has a later nonempty row, the model at `b` of its block
  (LLP 0158 B5), and the proposed comparison requires its successor in `w0`.
- **Item 7.** The certified observation of `B` is that of LLP 0158
  B7, with each Blob leaf observed by its bytes and its normalized
  type. Service is LLP 0158 B8, with LLP 0156 B14 step 5 for close.

**Import rows and hint rows.** The proposed transfer to `BBH` uses the cases of B21 and B22. A hint row reads, writes and registers on no chunk (LLP 0156
B14 step 4). So it changes no type, part or model chunk of a Blob, no
handler of a holder and no reference, and it makes no Blob.

**The Blob chunks on the client.** These are the facts of the pinned
client that `ST-B` reads. Each reads only the program state and the
bytes of the row.

1. **Routing.** All IDs are distinct (LLP 0158 B5), so no Blob row has
   an ID `si`. The rows of an input block route by ID to the chunk
   table, not to a controller (LLP 0158 B6).
2. **Type and part definitions.** A window is a `Uint8Array`, so its
   part row has the tag `o`
   (`Source packages/react-server/src/ReactFlightServer.js:5120@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`).
   It passes through `processFullBinaryRow`, whose case `o` gives the
   view of the input chunk when no earlier view is kept and a copy
   otherwise, and `resolveBuffer`, which installs an `INITIALIZED`
   chunk with a `null` reason
   (`Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:5880@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:952@f732f2ad70f3`).
   A long type takes a text definition, which installs an `INITIALIZED`
   text chunk
   (`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`).
   The type and part IDs occur only in the model at `b`, which follows
   them in their block. So no chunk exists at these IDs before their
   rows, and the write of a definition calls nothing (installation of
   LLP 0158 B6).
3. **The model at `b`.** `resolveModel` keeps a recipe at `b` when no
   chunk exists there. Otherwise it resolves the chunk in place, and,
   when the chunk has listeners, it parses the model at once and wakes
   them
   (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   A chunk exists at `b` before its row only when a parse of a holder
   made it (fact 4), and then it is `PENDING` with the references of
   that parse.
4. **The marker.** `$B` calls `getOutlinedModel` with `createBlob`
   (`Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   If the chunk at `b` is a recipe, that call parses it. The type and
   parts are installed (fact 2), so the chunk initializes and
   `createBlob` makes the Blob at once, with no dependency
   (`Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`).
   If no chunk exists at `b`, `getChunk` makes a `PENDING` chunk, and
   `waitForReference` adds one dependency to the handler of the
   running parse and puts a reference on that chunk
   (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2357@f732f2ad70f3`).
5. **Holders and their groups.** The **holder** of a marker is the
   chunk whose parse revives it: the item cell for a yield, and the
   outline `u` for a return, whose terminal cell holds a reference to
   `u` (LLP 0158 B6). The **group** of a holder is the set of Blob IDs
   whose markers its parse revives. A yield can have any finite group,
   and a return a group of at most one (LLP 0158 B1 item 2). Each
   missing ID of the group adds one dependency to the one handler of
   that parse. The row at a missing `b` initializes the chunk at `b`.
   Its reference makes the Blob, writes it at its position and removes
   one dependency
   (`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
   The row that removes the last dependency initializes the holder and
   dispatches its resolve array
   (`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
   For a return, `u` initializes, and the reference of the terminal
   parse on `u` then initializes the terminal cell in the same
   dispatch (LLP 0158 B6, deferred return; LLP 0160 B4). The rows of
   one group can come in any order that O1–O4 allow. Only the last of
   them grants.
6. **Blocked fill.** When an item fill or the terminal write in
   `close` parses the cell at once, because its resolve list is not
   `null` (fact 4 of B22), and that parse ends `BLOCKED`, the wake attaches the listeners
   again and calls no function
   (`Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`).
   No row names an iterator cell, so the listeners of a cell are
   functions and the test for a cycle there finds no reference. Then
   the fill increments `w`, or `close` increments `w` and resolves the
   surplus cells, which read no chunk and hold no Blob (fact 4 of B22,
   LLP 0158 B6 and B7).
7. **Deferred grant.** The grant of a blocked cell runs in the dispatch
   of the row at the last missing ID of its group. Row dispatch is not
   reentrant, so no fill and no `close` of any controller is active:
   the grant is at a step boundary of every controller. For its handle
   the open lemma of LLP 0157 B4 with its pending clause holds if `C`
   of that handle has not dispatched, and otherwise the closed lemma
   (LLP 0158 B6). For a designated cell of an `X` that several readers
   share, the one dispatch calls the entries of all readers and the
   React entries in their array order (L5 of LLP 0160 B2), with the
   one result object of the cell (LLP 0130 B4). A deferred terminal is
   after the latch. So a call inside its grant with `dρ < LC` takes
   the retained cell `dρ`, and a call with `dρ = LC` takes a fast-path
   chunk (closed lemma of LLP 0157 B4). A surplus cell is never
   deferred (LLP 0160 B4).
8. **Blob construction.** `createBlob` calls the `Blob` constructor of
   the client realm, which A3 and IN keep unmodified. So it runs no
   code of the program or of React (`RJ` for `SB` in B14). The Blob
   has the bytes of its parts in order and the normalized type (HR,
   LLP 0158 B7).

**Binary values and stable reads.** The value of a part chunk is a
view. B21 compares a binary value by its constructor and by its length
and bytes at the completion of its row, because its buffer and its
offset depend on the byte partition (stable receipt in B21). In `ST-M`
and `ST-X` no step of the client or the program reads these bytes
after the row, and the typed-array reads of B36 and the reads of
B37–B39 read them in a React job under `TS`. A part chunk is
different: the parse of the model at its `b` reads it, and that parse
can come much later than the part row. No other step reads it: no `$@`
names it and it is not in `C`. That parse calls `createBlob`, which
passes the part views to the `Blob` constructor
(`Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`),
and by HR the Blob keeps the bytes and the type that the construction
gets (LLP 0158 B1 item 5). An `o` part row with no earlier view keeps
a view of its input chunk (fact 2). A write to that chunk, a detach or
a transfer before the construction would change the bytes or the
length that the constructor reads. SIP forbids these until the
construction, which is the last read of the view. SIR gives the bytes
of the row at its completion. So the construction reads the bytes of
the part rows of `w0` in the run of `BBH`. In the client run of the
re-split the slices are fresh arrays that no code writes, detaches or
transfers (B21), so it reads the same bytes. The proposed comparison would require equal bytes and type at
`createBlob` and equal size, type and bytes of the Blobs. The correspondence of objects pairs them, because the same
entry makes them. No declared read reads a buffer, an offset, a part
chunk or the bytes of a Blob (B5).

**Program state.** The program state of B22, with the correspondence
of objects and the comparison of binary values of B21, and these
parts for each Blob leaf `β`:

- **The Blob chunks.** The chunks at the type ID, the part IDs and `b`
  of `β` that exist, each with its status, its value or recipe, its
  reason and its arrays, whose entries are references.
- **The holder.** The handler of each parse of its holder that waits,
  with its count, value and chunk, and each reference to the chunk at
  `b`, with its handler, parent, key, map `createBlob` and path. A
  holder can be a designated cell of an `X` that several readers
  share.
- **The Blob.** The Blob of `β` when it exists, with its size and type,
  and the position, the bindings and the positions of `C` that hold
  the result object that reaches it.

**Proposed `ST-B` comparison (slice transfer with Blob leaves).** Take a completed
run of an input `BBH` of `MBH` under a program, and the re-split of its
accepted bytes, with slices `1..q`. Run the client and the program on
the re-split and then EOF, under the paired sequence of the run of
`BBH` as in `ST-M`. The proposed check would compare program state after
each slice, job and EOF. Its slice comparison includes the ordered
events of `ST-X` and the installations of definitions, recipes at
each `b`, Blob constructions, dependency changes, holder
initializations and deferred grants. Its job comparison includes
calls, parses, registrations and grants.

*Explanation.* By induction over the paired sequence. The proposed comparison uses `ST-M` and `ST-X` with these additions.

1. **Base.** Before slice 1 no Blob chunk, handler or Blob exists.
2. **A slice.** A type or part definition writes only its own new
   chunk, which has no array, and calls nothing (fact 2). The model at
   `b` keeps a recipe or resolves the chunk at `b` (fact 3). With
   references it parses at once, makes the Blob (fact 8) and fulfills
   each reference (fact 5). If it removes the last dependency of a
   holder, the holder initializes and its array is dispatched at a
   step boundary of every controller (fact 7). A call inside that
   dispatch is an ordinary call by facts 2 and 3 of B22. A parse of a
   cell in a fill or in `close` revives each marker by fact 4. Whether
   the chunk at `b` is a recipe, initialized or missing is part of the
   program state, and the proposed comparison would match blocked cells, added
   dependencies and Blobs made without waiting. A blocked
   fill acts by fact 6. A row at `b` after `C` of its handle wakes a
   deferred item cell or a deferred terminal after the latch, and a
   call there selects its cell by the closed lemma. Each of these
   steps reads only the program state and the bytes of the row. The proposed comparison would check equal completion effects under
   equal prior program state. A hint row changes none of this
   (paragraph above).
3. **Empty length rows.** The proposed check uses step 3 of `ST-M` with `E`
   also an empty part definition of a Blob, with its successor from
   server inventory item 6. `E` writes only its own chunk, which has
   no array, so its write calls nothing.
4. **A job.** The proposed check uses step 4 of `ST-X`. A `then` of a node
   or of React on a recipe cell parses it in that job, by fact 4: the
   late form of LLP 0160 B4, deferred when the model at some `b` of its
   group is missing. A parse of `u` through a terminal recipe acts in
   the same way. The proposed job comparison would match constructed Blobs and
   added dependencies from paired program state.
5. **EOF.** Every row of `w0` precedes EOF (server inventory item 5).
   So at EOF each chunk at a type, part or Blob ID is installed, a
   recipe or initialized, and no handler waits: a parse that blocked
   on some `b` was released by the row at `b`. The sweep acts only on
   a `PENDING` chunk, on a `PENDING_WEAK` chunk when the flag of weak
   thenables is on, and on an `INITIALIZED` chunk with a reason
   (`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1553@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1557@f732f2ad70f3`).
   No chunk at a Blob ID is pending of either kind at EOF.
   A definition and an initialized model chunk have a `null` reason,
   and a recipe is neither. So the sweep changes no Blob chunk, and
   step 5 of the argument of `ST-X` treats the controllers. A parse after
   EOF finds every chunk at a Blob ID of its group, so it makes each
   Blob at once and never takes the error chunk that `getChunk` makes
   for a missing ID after close
   (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
6. **Extra entries.** As in step 6 of the argument of `ST-M`.

The proposed check would match grant kind, grant step and parse
step for each cell of `BBH` and the re-split under paired sequence. They can differ between two runs of
`BBH` (LLP 0160 B4, Summary). B23 compares two runs of `BBH` only
through `≈` of B5 (Claim below).

**The client run of the re-split.** The proposed transfer uses B22 for `BBH` with these client lemmas added for the Blob leaves: LLP 0158 B6
(routing, installation, local rank, grant wakes in a fill and at a
step boundary, and the deferred return), LLP 0158 B7 (outcomes and
the shared Blob of a designated cell), LLP 0158 B8 (service),
LLP 0160 B1 item 4 with B3 and B4 (delivery and the deferred grants),
and LLP 0127 B4–B5 and LLP 0128 B4–B5 for each handle through the
projection of LLP 0158 B5. The proposed read comparison uses these cases of B21:

- LLP 0158 B6 reads the pinned client, the IDs, the order of the rows
  in each input block and the edges of the local rank. LLP 0158 B3 and
  B5 give these for every word with O1–O4, and server inventory
  items 3 and 6 give them for `w0`.
- LLP 0158 B7 reads B6, LLP 0157 B4–B5 and the client construction of
  HR, which is a premise.
- LLP 0158 B8 reads the read, ping and batch service and complete FIFO
  delivery. For the virtual run the server service enters only as the
  delivery of every row of `w0`, which A5 and SV of B21 give in a
  completed run of `BBH` (server inventory item 5).
- LLP 0160 B3 and B4 read the pinned client, the rows at each `b` and
  the calls of the program.
- LLP 0127 B4–B5 and LLP 0128 B4–B5 read the projection of LLP 0158
  B5, a fact of `w0` by server inventory item 6, and stable FIFO
  delivery, which SI gives.

None of them reads the execution premise of LLP 0156 B12, a ledger
premise, a host write result, a host read schedule or a server state
other than the rows. The proposed comparison uses the candidate word of `B` for the
completing client re-split. It would compare call outcomes, Blob
bytes and type, one Blob per leaf shared through a designated cell
and one call per eager, late or deferred registration.

**The route through `D` for the run of `BBH`.** The proposed `ST-B` relation compares program state of `BBH` with
the client re-split after each paired slice, job and EOF, using
these additional cases of B22:

1. **Nodes and counts.** Lemma N reads LLP 0160 B3 with B4 for a
   registration with a deferred grant, through LLP 0160 B1 item 4. The proposed check expects one call per deferred grant (LLP 0160
   B4) and uses the B22 cases for Lemmas O and S. A loop of `ΠN` over a handle with Blob leaves gets a deferred
   result object at its `await` only after every Blob position of it
   is filled.
2. **L1.** The proposed comparison uses the certified observation of `B` from Server inventory item 7 for completed runs of `BBH`. The proposed transfer uses the `EX` obligations of B3, B16 and B17
   with the parse forms of LLP 0158 B6, as `EX` for `SB` in B14 reads
   them: each Blob position gets the Blob of its own `b`, made once,
   in the parse when the row at `b` came first, and by the reference
   otherwise. React registers only on the cells in `C`, never on
   chunk 0, on `u`, on a chunk at a Blob ID or on a definition: no
   `$@` names them and they are not in `C`. A React `then` that first
   reaches a recipe cell parses it in a React job, in the late form,
   deferred when a row at some `b` is missing. So React changes only
   the step of a parse and the kind of a grant.
3. **L2.** The proposed check expects one call per React registration on a
   deferred cell, in the dispatch of the last group row, with the
   result object of the parse (LLP 0160 B4). The candidate `RJ`
   case is this dispatch: the
   dispatch calls `createBlob`, which runs no code of the program or
   of React (fact 8), and then the entries of the array. Chunk 0 is
   never a holder, because no Blob is reachable from the root or the
   ordinary part (LLP 0158 B1 item 4). So `f0` is not among the
   entries. The React entries are `noop`, `onResolution` and `settle`
   (B3 items 2–4), and the program functions are those of the sites,
   run as path-D nodes (B16).
4. **L3.** The write sites of `WS` that the Blob work reaches are the
   parse that makes an object and the write of a Blob position by a
   reference
   (`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`),
   as in B14. The proposed comparison would require every Blob position to be
   written before the first grant (LLP 0160 B4) so no read of `C`
   sees a placeholder.
   The hint path writes no slot (`RJ-H` item 2).
5. **Render capture.** As in B22. A Blob is in the reads only through
   the result object of a cell in `C`.
6. **EOF.** Step 5 of `ST-B` and item 6 of the route of B21.

**Proposed claim.** The B5–B8 transfer to establish concerns `MBH` with a program of `Π`, `ΠL` or `ΠN`
and `≈` of B5 for the base input, for the container only, under HD,
HN, CD, HL, HE and SI in addition to the premises above. Take an input
`BBH` of `MBH`, a program, code of `PB` with `T`, and two schedules
that complete and satisfy `RS`, with H1–H3 and `FA` for `ΠN`. The proposed comparison requires equality of the two sampled host observations of the container.

*Explanation.* `ST-B`, the client run of the re-split and the route above supply cases for the proposed root grant, N, O, NN
and S, L1–L3, site and chunk delivery, `RJ` and `EX` checks. The proposed B5 transfer uses `≈` of `B`: the
declared reads of B22, with each Blob leaf by its bytes and normalized
type (LLP 0158 B7), as LLP 0156 B14 step 7 carries them to `BBH`. The proposed read comparison would check equal `b.size`, `b.type`
and `instanceof Blob` results across runs. The bytes of a Blob, the identity of a Blob and the part
views are not declared reads (B5). Relation 3 of LLP 0157 B5 and the
wrapper shape stay outside `≈`, as in B22. The proposed B6 and B7 checks use one `render` in `f0`. Equal sampled host observations would require the proposed B8 transfer. The hint writes are outside the container (`RJ-H`
item 3), the mutation tracking of the hint path changes no read of a
render or a commit, the later React listeners are inert (`RL`), and HE
covers the later host code.

**What B23 does not claim.** The paragraph of B22 holds with `BBH` in
place of `XH`. In addition, B23 does not claim that two runs of `BBH`
have the same grant kinds, grant steps, parse steps or order of the
listener calls, the same time of a Blob construction, the same host
read schedule on the server, or the same buffers and offsets of the
part views. It compares Blobs only by their size and type in the
container reads.

**Limits.** Each names its first missing obligation.

- **The variants of LLP 0158 B12–B14 with hints.** `MB1`, `MB1+` and
  several Blob leaves in one return are not in `MBH`. LLP 0156 B15
  gives their hint inventory, and B24 proposes a comparison for them.
- **One `X` as the only root field with hints.** B24 proposes a comparison for `MX1H`.
- **Blob root fields and fresh trees with hints (`MRFH`).** B25 proposes a comparison for them, with `ST-F`. The other inputs of LLP 0159 with hints
  are as in the limits of B25.
- **Shared Blobs, failed or canceled reads, abort, `File` and
  subclasses.** As in LLP 0158 B10.
- **Input that a host writes, detaches or transfers.** SI is a
  premise. Without SIR a row that spans input chunks can complete with
  other bytes, and without SIP a part view that shares an input chunk
  can give a Blob other bytes or another length.
- **Reads of Blob bytes and identity.** L4, as in B10.
- **The other limits of B22.**

### B24: One-field variants and several Blob leaves in one return, with hints

Prose-only. B22 and B23 need `k ≥ 2` fields for `MB` and another
field beside an `X` for `MX`. This section proposes a comparison for the classes of
LLP 0156 B15 to the container: `MX1H` through `ST-X` with one field,
`MB1H` and `MB1+H` through `ST-B` with one field, and `MBH`, `MB1H`
and `MB1+H` with W13 (several Blob leaves in one return) through
`ST-B` with an exact dependency count for the outline of the return.
No model result is a premise: not the models of LLP 0156 B8,
LLP 0157 B9 or LLP 0143 B8, the re-split model of LLP 0143 B6 or the
cut reachability of LLP 0148 B6. No model run checks `MX1`, `MB1` or
`MB1+` (LLP 0157 B12, LLP 0158 B12 and B14).

**Inputs.** An input `BH` of one of these classes has a base input
`B` (LLP 0156 B15). Take these premises:

- the premises of the base: LLP 0157 B12 for `MX1`, with items 1 and
  3–6 of LLP 0157 B1 and the bounds of LLP 0157 B4; LLP 0158 B12 or
  B14 for `MB1` or `MB1+`, with items 2–7 of LLP 0158 B1; LLP 0158 B1
  for `MB`; and LLP 0158 B13 for W13;
- the premise of no authored ledger use of LLP 0156 B12, with the
  first and third items of its execution premise and its host premise,
  EH in place of the second item, and KH1–KH5, as LLP 0156 B15 reads
  them;
- the family premises of B1 for `B`: P1–P5 of LLP 0155 B1 for each
  handle, with P2 replaced by the reader structure of LLP 0157 B4 for
  an `X` handle, NS, SV with the service of LLP 0157 B6 or LLP 0158
  B8, IN and H1–H3 of LLP 0160 B1, and A1–A7 of LLP 0161 B1;
- SIR of B21, and SI of B23 when `B` has a Blob leaf;
- HD, HN, CD, HL and HE of B11.

The profile, the client and the programs are those of B21, with `B`
in place of its base input. B1 puts `B` in `D`: it lists `MX1`, and
`MB`, `MB1` and `MB1+` with the widening of LLP 0158 B13. LLP 0160 B1
item 3 with B11 takes the one handle of `MX1`, and item 4 takes each
handle with the Blob leaves of LLP 0158 B12–B14.

**Actual and erased.** The proposed transfer uses items 1–4 of B21 for `BH`, with
LLP 0157 B8 through its B12 item 5 and LLP 0158 B9 through its B12
item 7, B13 and B14 item 6 added to the bridges of item 1. So `BH` is
not claimed to be in `D`, and the server facts of the run of `BH`
come from LLP 0156 B15 only. The erased object is the word `w0` of a
completed run of `BH` and the client run of its re-split, a virtual
run as in B22. B24 does not claim that a writable produces the
re-split, that a run of `B` produces `w0`, or that a run of `B` has
the same host write results or the same host read schedule.

**The server inventory.** The proposed server comparison would check items 1–7 of B21 for
`BH` as read in LLP 0156 B15, with the readings of B22
for an `X` field and of B23 for the Blob work. With one field the
clauses on another handle are vacuous. For `MX1` and `MB1` the
clauses on the ordinary part, its import rows and its Promise tasks
are vacuous too, and every completion returns at the first test of
`completeLedgerWork` (LLP 0156 B15 step 2). With W13 the Blob tasks
of a return start in the retry of its outline `u`, and every one of
them is retried before close (LLP 0156 B15 steps 1 and 5).

**One field.** The arguments of `ST-M`, `ST-X` and `ST-B` use no second
field and no ordinary part:

1. Each step of `ST-M` reads the program state and the bytes of the
   row. With an empty ordinary part the chunks of the ordinary part
   do not exist, and the root row is still a model row at ID 0 with
   the root callback `f0` on chunk 0. In step 3 the next row of `w0`
   after an empty length row is a row of the same handle, another
   empty row, an import row, or for `MB1+` a row of the ordinary part
   (LLP 0156 B15 step 6).
2. Facts 1–6 of B22 are facts about one controller and its readers.
   Step 2 of `ST-X` says that a row at `si` reaches only that
   controller, which holds with one handle.
3. Facts 1–8 of B23 are facts about one leaf, one holder and the
   controller of its handle. Fact 7 reads every controller, which is
   the one controller here.

These cases explain the proposed `ST-X` transfer for `MX1H` and `ST-B` transfer for `MB1H` and `MB1+H` without W13.

**Several Blob leaves in one return: the exact count.** Fix a field
whose return `r` holds `p ≥ 2` Blob leaves, with the outline `u` and
the Blob IDs `b1, …, bp` (LLP 0158 B13). The return is not itself a
Blob. These are facts of the pinned client and of `w0`:

1. **Who names `u` and each `bj`.** Only the model at `u` names the
   `bj`, with one marker each, and only the terminal names `u`
   (LLP 0158 B1 item 4, B13). The row at `u` precedes `C` (LLP 0158
   B13). So when that row completes, no chunk exists at `u`, and it
   keeps a recipe. The first parse of `u` is inside the parse of the
   terminal cell, and `u` is parsed once. A chunk exists at `bj`
   before its row only if that parse made it.
2. **One handler for the parse of `u`.** `initializeModelChunk` saves
   the handler of the running parse and restores it on exit, and
   `beginChunkInitialization` starts the parse of `u` with no handler
   (`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`).
   Each marker calls `getOutlinedModel` with `createBlob`. If the
   chunk at `bj` is a recipe, a nested parse initializes it with its
   own handler, because its type and parts are installed (fact 2 of
   B23), and the Blob is made at once with no dependency. If no chunk
   exists at `bj`, `getChunk` makes a `PENDING` chunk, and
   `waitForReference` makes the handler of the parse of `u` with one
   dependency or adds one to it
   (`Source packages/react-client/src/ReactFlightClient.js:2360@f732f2ad70f3`).
   By fact 1 no other case occurs. So at the end of the parse the
   handler of `u` counts exactly the `j` whose row at `bj` has not
   completed. Call that number `q`, with `0 ≤ q ≤ p`.
3. **The end of the parse.** With `q = 0` the parse initializes `u`.
   With `q > 0`, `u` stays `BLOCKED` with that handler
   (`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
   the test at line 1328 of that file), and the parse of the
   terminal adds one dependency on `u` to its own handler
   (`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).
4. **The releases.** A later row at a missing `bj` finds a `PENDING`
   chunk with one reference, so it parses at once, initializes the
   chunk and calls `fulfillReference`. That call makes the Blob,
   writes it at its position in the value of `u` and removes one
   dependency
   (`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2273@f732f2ad70f3`).
   At zero, `initializeChunkIfUnblocked` initializes `u`
   (`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`).
   That wakes the reference of the terminal, which removes its one
   dependency, and the terminal cell initializes and dispatches its
   arrays in the same dispatch
   (`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
   The proposed exact count expects `q` releases of one dependency
   each, with only the last granting the terminal and all Blob
   positions written before `u` initializes.

The program state of B23 holds the chunks at the `bj`, the handler of
`u` with its count and the reference of the terminal. The proposed transfer would match `q`, blocked state and granting
row from paired pre-parse state. It uses B23 fact 5 with the group
`{b1, …, bp}` and count `q` as a candidate for arbitrary finite
returns. It uses fact 7 for a grant in the last dispatch, which is the deferred return
of LLP 0158 B6 when that row follows `C`. The order of the rows at the
`bj` changes which row grants, not the value or the count. These cases explain the proposed `ST-B` transfer for `MBH`, `MB1H` and `MB1+H` with W13.

**The client run of the re-split.** The proposed transfer uses the B22 and B23 paragraphs for `BH`, with the client lemmas of the base read through its
section: LLP 0157 B4–B6 through LLP 0157 B12 items 3 and 4, and
LLP 0160 B2–B7 through LLP 0160 B11, for `MX1`; LLP 0158 B6–B8
through LLP 0158 B12 items 5 and 6 and B14 items 4 and 5; LLP 0158 B13
for W13, with LLP 0128 B3–B5 in place of the single Blob return of
LLP 0127; and LLP 0127–0128 B4–B5 through the projection of LLP 0158
B5, which removes no row for `MB1` (LLP 0158 B12 item 4) and the rows
of the ordinary part for `MB1+` (LLP 0158 B14 item 3). The check of
the reads of B21, B22 and B23 holds for these lemmas: they read the
pinned client, the rows of `w0` with the facts of LLP 0156 B15 steps 3
and 6, the call program, delivery and premises. None of them reads
the execution premise of LLP 0156 B12, a ledger premise, a host write
result, a host read schedule or a server state other than the rows.

**The route through `D` for the run of `BH`.** The proposed `ST-X` or `ST-B` comparison would match program state
after paired slices, jobs and EOF. It uses B22 for `MX1H` with N
through LLP 0160 B1 item 3 and B11, and B23 for the other classes
with N through LLP 0160 B1 item 4 and B4. With W13, L3
reads item 4 of the count above: each Blob position of `u` is written
before its terminal grant.

**Proposed claim.** The B5–B8 transfer to establish concerns `MX1H`, `MB1H` and `MB1+H`, and for `MBH`,
`MB1H` and `MB1+H` with W13, with a program of `Π`, `ΠL` or `ΠN` and
`≈` of B5 for the base input, for the container only, under HD, HN,
CD, HL, HE and SIR, with SI when the base has a Blob leaf, in addition
to the premises above. Take an input `BH` of one of these classes, a
program, code of `PB` with `T`, and two schedules that complete and
satisfy `RS`, with H1–H3 and `FA` for `ΠN`. The proposed comparison requires equality of the two sampled host observations of the container.

*Explanation.* As the arguments of the claims of B22 for `MX1H` and of B23 for
the other classes, with `ST-X` or `ST-B` from the paragraphs above,
the client run of the re-split and the route above. The declared
reads are those of B22 or B23, as LLP 0156 B15 step 7 carries the
observation of the base to `BH`.

**What B24 does not claim.** The paragraphs of B22 and B23 hold with
`BH` in place of `XH` and `BBH`. B24 does not claim that a run of `B`
produces `w0` or the re-split, that the runs of `BH` and `B` reach the
same states, or any host effect of a hint. It does not claim that two
runs of `BH` have the same count `q`, the same granting row or the
same parse step of `u`.

**Limits.** Each names its first missing obligation.

- **Blob root fields and fresh trees with hints (`MRFH`).** B25 proposes a comparison for them, with the slice transfer `ST-F` for the root, list and
  Promise groups of LLP 0159 B19. The inputs of LLP 0159 outside `MRF`
  stay open, as in the limits of B25.
- **A hint in the method function of an `X` field and the other hint
  sites.** As in the limits of LLP 0156 B14.
- **The standalone roots of LLP 0130 with hints.** Take a root of
  LLP 0130 B1 whose generator `g` makes calls before its first
  suspension. Let its base be the same root with `g` without these
  calls. B15 puts that base in `MX1` when it is in `SX0`, and in `MB1`
  with an `X` field when it is in `SXB`, under items 1–4 of B15 for
  the base. If the calls satisfy KH1–KH5 and EH of LLP 0156 B14, and the
  base has these premises, the root is an input of `MX1H` or `MB1H`
  (LLP 0156 B15). Then B24 proposes a comparison for it under a program of `Π`, `ΠL` or
  `ΠN` for the one field, with SIR, and with SI for a base in `SXB`.
  `ΠX` of B15 is a program of `Π`. This is the only overlap that B24
  claims. G forbids every hint, so `SX` itself has no hint, and B15
  says nothing about these roots. A root of LLP 0130 with hints under
  the premises of LLP 0130 alone, in its ledger-off profile without
  LG, is not examined: LG is first missing, as for `SX` (B15). A hint
  in the method function of `I` or at another site is outside KH2 and
  EH, as in the limits of LLP 0156 B14.
- **The other limits of B23.**

### B25: Blob root fields and fresh trees with hints (`MRFH`)

Prose-only. B21–B24 propose comparisons for the hinted classes whose base has Blob
leaves only in iterator outcomes. This section proposes a comparison for the class
`MRFH` of LLP 0156 B16 to the container: the inputs of `MRF` of
LLP 0159 B19, with tree fields beside the iterator fields of a base
`M`, `MX`, `MX1`, `MB`, `MB1` or `MB1+`, whose generators make
admitted hint calls before they first suspend. Their first missing
obligation was a slice transfer for the root, list and Promise groups
of LLP 0159 B19. B25 describes it as the claim `ST-F`,
which adds to `ST-B` the chunks at each Blob, list and Promise ID of
the trees, the root group with its Blob and list dependencies, the
list and Promise groups, the nested parses and the release chain. It
then reads the route through `D` for the client run of the re-split,
as B21–B24 do. No model result is a premise. No model run checks
`MRF` or `MRFH`.

**Inputs.** An input `BH` of `MRFH` has a base input `B` of `MRF`,
and `B` has the base input `B0` (LLP 0156 B16). Take these premises:

- the premises of `MRF` for `B`: those of LLP 0159 B1, B12–B15, B17
  and B19, over the premises of `B0` that B21–B24 take for it. These
  are LLP 0156 B10 and LLP 0134 for `M`, LLP 0157 B1 with the bounds
  of LLP 0157 B4 for `MX`, LLP 0157 B12 for `MX1`, LLP 0158 B1 for
  `MB`, LLP 0158 B12 or B14 for `MB1` or `MB1+`, and LLP 0158 B13 for
  W13;
- the premise of no authored ledger use of LLP 0156 B12, with the
  first and third items of its execution premise and its host premise,
  EH in place of the second item, and KH1–KH5 and KR, as LLP 0156 B16
  reads them. By EH the root walk, each list frame, each retry of a
  Promise task, each Promise of a tree and the host read code of each
  Blob make no hint;
- the family premises of B1 for `B`: P1–P5 of LLP 0155 B1 for each
  handle, with P2 replaced by the reader structure of LLP 0157 B4 for
  an `X` handle, NS, SV with the service of LLP 0159 B8 and B19 over
  that of `B0`, IN and H1–H3 of LLP 0160 B1, and A1–A7 of LLP 0161 B1,
  which B25 reads for the client run of the re-split;
- SIR of B21, and SI of B23 when `B` has a Blob, in a tree or in an
  iterator outcome. SIP applies to each part row of each Blob, those
  of the trees included;
- HD, HN, CD, HL and HE of B11.

The profile and the client are those of B21. A **program** of `MRFH`
is a program of `Π`, `ΠL` or `ΠN` for `B` (B1, B16, B17), with H1–H3
for each path-N registration and `FA` for each loop of `ΠN` (B17). Its
calls are the call program of KH5. `B` is an input of `MRF` over one
of the bases of B1, so `B` is in `D`.

**Actual and erased.** The proposed transfer uses B21 items 1–4 with `BH` in place of its
input and `B` in place of `M`, with the ledger steps of LLP 0159 B9
and of the ledger flag paragraph of its B19 added to the bridges of
item 1 for `B0`. So `BH` is not claimed to be in `D`, and the server
facts of the run of `BH` come from LLP 0156 B16 only. The erased
object is the word `w0` of a completed run of `BH` and the client run
of its re-split (LLP 0156 B16 step 6), a virtual run as in B22. B25
does not claim that a writable produces the re-split, that a run of
`B` produces `w0`, or that a run of `B` has the same host write
results, the same host read schedule, the same Promise fulfillment
order or the same flush cuts.

**The server inventory.** The proposed server comparison uses B21 items 1–7 for `BH` as
read in LLP 0156 B16, with the readings of B22
for an `X` field, of B23 for the Blob leaves of the outcomes, of B24
for one field and W13, and these readings for the new work:

- **Item 1.** Every hint call runs in the root task, beside the Blob
  tasks, readers, abort listeners and first reads that the root walk
  starts and the nested list frames (LLP 0156 B16 step 1). The hint
  rows are `Hcert` of the joined program, in the walk order of the
  iterator fields among all fields (KH3).
- **Item 2.** The bridge adds the steps of LLP 0159 B9 and B19 with
  the creators of LLP 0159 B19 unchanged (LLP 0156 B16 step 2).
- **Item 3.** At the end of the root task the runs of `BH` and `B`
  have the same Blob, list and Promise work. Each later job of `BH`
  pushes the rows of the same job of `B`: a Promise batch with its
  retries of `q` and their nested list frames, an item or done job, a
  Blob read step and a Blob batch (LLP 0156 B16 step 3). The proposed transfer would check the base conditions of LLP 0159
  B3, B5 and B19: one ID and one pending unit
  for each chunk node, the row at each `L` and `q`, the input block of
  each Blob, and the order facts P1–P3. No client call reaches the
  server, so the rows of `w0` do not depend on a call of the program
  or of React.
- **Item 4.** The new rows are model rows at `b`, `q` and `L`, `o`
  part pairs and `T` pairs, each with a hex ID and a colon
  (LLP 0156 B16 step 4).
- **Item 5.** When the response closes, every Promise task and every
  list task is done and every Blob task is retried (LLP 0156 B16
  step 5). So the row at each `q` and `L` and each input block is in
  `w0`, and EOF follows every row.
- **Item 6.** The certificate of `w0` uses O1–O4 of LLP 0158 B3, P1–P3
  of LLP 0159 B19 and the token inductions of LLP 0134 B8. An empty
  length row of the new work is an empty Blob window, and the model at
  `b` follows it in its block (LLP 0156 B16 step 6). The proposed check requires its successor in `w0`. It can be an import row or a row of any owner.
- **Item 7.** The certified observation of `B` is that of LLP 0159 B7
  with the additions of its B12–B14, B17 and B19, over the observation
  of `B0`. Service is that of LLP 0159 B8 and B19, with LLP 0156 B16
  step 5 for close (LLP 0156 B16 step 7).

**Import rows and hint rows.** The proposed transfer uses the cases of B21–B23 for `BH`. The trees hold no registry symbol, so they add no import row
(LLP 0156 B16 step 5). A hint row reads, writes and registers on no
chunk (LLP 0156 B16 step 4). So it changes no chunk at a `b`, `q` or
`L`, no type or part definition, no handler of the root group, a list
group or a Promise group, and no reference, and it makes no Blob, Map
or Set.

**The new chunks on the client.** These are the facts of the pinned
client and of `w0` that `ST-F` reads. Each reads only the program
state and the bytes of the row that it completes, with one addition:
`createBlob` in facts 7 and 8 also reads the bytes of the part views
of its Blob. These views are values of part chunks, so they are in
the program state, and their bytes are those of earlier part rows,
which SI with SIP keeps unchanged until the construction (paragraph
on binary values below).

1. **Routing.** The IDs `b`, `q` and `L` of the trees are fresh and
   distinct (LLP 0159 B5 and B19). So no new row has an ID `si`, and
   each new row routes by its ID to the chunk table (LLP 0159 B6). No
   new row reaches a controller, and no row of a handle reaches a new
   chunk.
2. **Definitions.** The proposed transfer uses B23 fact 2 for the type and part
   definitions of each Blob of a tree. Their IDs occur only in the
   model at `b`, which follows them in its block (installation of
   LLP 0159 B6). So the write of a definition calls nothing.
3. **The model at `b`.** The proposed transfer uses B23 fact 3. A chunk exists at `b`
   before its row only when the parse of its holder found the row
   missing. Then the chunk is `PENDING` with the one reference of that
   parse (LLP 0159 B15 claim 2 and U2).
4. **The row at `L`.** Only the row of the holder of `L` names `L`,
   and the row at `L` precedes it (P1, U2). So no chunk exists at `L`
   at its fill, and the fill keeps a recipe
   (`Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`).
   The parse of `L` is nested in the one parse of its holder, through
   `getOutlinedModel`
   (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
   It starts with no handler and restores the handler of the holder
   (`Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   It ends `INITIALIZED`, and the mapper makes the Map or Set once,
   or it ends `BLOCKED` with its value and chunk on its own handler
   (`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`),
   and the handler of the holder gets one dependency (LLP 0159 B15
   claims 1, 3 and 4).
5. **The row at `q`.** Only one `$@` in the row of the holder of `q`
   names `q`. It returns the chunk from `getChunk`, and it adds no
   dependency and no entry
   (`Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
   The holder row precedes the row at `q` (P2). So a chunk exists at
   `q` before its row only when a parse of the holder ran, and then it
   is `PENDING`. Its list holds only the entries of React: a program
   function is an entry only of chunk 0 and of an iterator site (B1,
   B16), and React registers only on admitted chunks (B2 item 5,
   LLP 0161 B2). The fill keeps a recipe, or resolves the chunk in
   place and parses it at once when its resolve list is not `null`
   (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
   Otherwise the first `then` parses it (LLP 0161 B7). A row at `q`
   with a short scalar completes in its parse (LLP 0159 B19, client).
6. **Holders and their groups.** The holders of the new work are
   chunk 0, each `q` and each `L` (LLP 0159 B19). Each parse of a
   holder has one handler. At the end of the parse its count is that
   of the group lemma of LLP 0159 B19: one dependency for each Blob use
   whose model at `b` is missing, one for each list use whose parse
   ends with a dependency, and for the root also the base dependencies
   of `B0` (LLP 0159 B6). A `$@`, an inline node and a short scalar add
   none. A record or an array is revived in place in the row of its
   holder
   (`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
   So the count is a function of the program state at the parse: of
   the chunks that exist at the `b` and `L` of the row and of their
   status.
7. **The release chain.** A row at a missing `b` finds the chunk at
   `b` with one reference. So its fill parses it at once, and the
   reference runs `createBlob` once, writes the Blob into its slot and
   removes one dependency
   (`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`).
   At the empty key of a whole result it also sets the handler value
   (LLP 0159 B15 claim 5).
   At zero, `initializeChunkIfUnblocked` initializes the holder with
   the handler value, and its arrays are dispatched
   (`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
   The one entry of a list is the reference of its holder. It runs
   `createMap` or `createSet` once on the filled list, writes the
   result into its slot and removes one dependency of that holder.
   The chain goes up through lists. It stops at the first holder that
   still has a dependency, or at chunk 0 or a `q`, which initializes
   and dispatches its arrays: `f0` for chunk 0, and the React entries
   for a `q`. For the root, a late writer of `B0` can also remove the
   last dependency (LLP 0159 B6). The whole chain runs in the dispatch
   of that one row. No parse is active, and row dispatch is not
   reentrant, so the chain is at a step boundary of every controller
   (release chain of LLP 0159 B19, LLP 0161 B7 item 1).
8. **Construction.** `createBlob` calls `slice(1)` on its parsed model
   array and passes the part views and a fresh options object with
   the type to the `Blob` constructor of the client realm
   (`Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`).
   `createMap` and `createSet` pass the filled list to the `Map` and
   `Set` constructors
   (`Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2898@f732f2ad70f3`).
   Each of these constructors iterates the list or the parts with the
   array iterator, and the `Map` and `Set` constructors call `set` or
   `add` of the new collection with each pair or member. A3 of LLP 0161
   B1 keeps `Map`, `Set`, `Blob`, `Array.prototype` and
   `Object.prototype` unmodified, and IN of LLP 0160 B1 the other
   intrinsics. So these calls run no code of the program or of React.
   The proposed allocation check expects one construction per Blob,
   Map and Set (LLP 0159 B19).
9. **No alias and no cycle step.** A1 holds for the new work by N6 and
   U2 of LLP 0159 B19, with no same-row alias, because no node has a
   second path (LLP 0159 B19 item 6). So the cycle steps of 1232 and
   785 do not run for a new chunk. The same-row aliases of `B0` are
   those of `ST-M` (LLP 0161 B11).

**Binary values and stable reads.** The proposed transfer uses the B23 cases for each Blob of a tree. The part views of the Blob are read only by
`createBlob`, in the parse that revives its marker or in the release
of fact 7. That parse can be late: the parse of a `q` in a React job.
It can also never run, when no parse reaches the holder row, for
example when React never reads the chunk of a `q` that holds it. Then
the model at `b` stays a recipe, the window of SIP has no end, and
SIR covers the reads of that run, as in B23. The rows at `q` and `L`
are model rows, and no step of the client or the program reads a
binary value after its row. The typed-array reads of B36 and the
reads of B37–B39 read one in a React job under `TS`.

**Program state.** The program state of B23, with these parts for
the new work:

- **The new chunks.** The chunks that exist at each `b`, at its type
  and part IDs, at each `L` and at each `q`, each with its status, its
  value or recipe, its reason and its arrays.
- **The holders.** The handler of each parse of chunk 0, a `q` or an
  `L` that waits, with its count, value and chunk, and each reference
  to a chunk at `b` or `L`, with its handler, parent, key, mapper and
  path.
- **The decoded trees.** Each record, array, Blob, Map and Set that a
  parse or a release made, with its slots, the placeholder slots
  included, the size and type of each Blob, and the bindings of the
  program and React that reach it.

**Proposed `ST-F` comparison (slice transfer with fresh trees).** Take a completed
run of an input `BH` of `MRFH` under a program, and the re-split of its
accepted bytes (server inventory item 6). Run the client and the
program on the re-split and then EOF, under the paired sequence of the
run of `BH` as in `ST-M`. The proposed comparison would match program state after each slice,
job and EOF. It compares ordered slice events of `ST-B` and the
installations at `b`, `L` and `q`, holder parses, dependency changes,
Blob, Map and Set constructions, release chains and initializations,
and grants on chunk 0 and each `q`. The job comparison includes
calls, parses, registrations and grants.

*Explanation.* By induction over the paired sequence. The proposed comparison uses `ST-M`, `ST-X` and `ST-B` for `B0`,
with B24 for one field and W13, and these additions.

1. **Base.** Before slice 1 no new chunk, handler, reference or
   decoded node exists. Chunk 0 is `PENDING` with `f0` on its array
   (`ST-M` step 1).
2. **A slice.** A definition writes only its own new chunk, which has
   no array (fact 2). A row at `L` keeps a recipe (fact 4). A row at
   `q` keeps a recipe or resolves its chunk in place, and with a
   resolve list it parses at once (fact 5). A row at `b` keeps a
   recipe or resolves its chunk and runs the release chain (facts 3
   and 7). The parse of a holder, in a fill, revives each marker by
   facts 4–6. Whether a chunk at a `b`, `L` or `q` exists, and its
   status, are parts of the program state. The proposed comparison would match blocked holders and counts,
   chunks and Blob, Map and Set allocation. The chain runs at a step
   boundary of every controller (fact 7). So a call that `f0` makes
   there is an ordinary call: by step 2 of the argument of `ST-M` for a
   single-shot handle, and by facts 2 and 3 of B22 with the open or
   closed lemma of LLP 0157 B4 for an `X` (fact 7 of B23).
   Each of these steps reads only the program state and the bytes of
   the row, and `createBlob` also the part views of the program state
   (facts 7 and 8). The proposed check would match completion effects under paired
   prior state. A
   hint row changes none of this (paragraph above).
3. **Empty length rows.** The proposed check uses `ST-B` step 3 with `E`
   also an empty part definition of a Blob of a tree, with its
   successor from server inventory item 6. `E` writes only its own
   chunk, which has no array.
4. **A job.** The proposed job check uses `ST-B` step 4. A `then` of React on
   a recipe at `q` parses it in that job, in the late form of
   LLP 0161 B7. That parse revives the markers of its row by facts 4–6,
   with the nested parses of its lists, and it can end blocked on a
   missing `b`. A `then` of React on a blocked or pending `q` adds its
   entry. No node registers on a `q` (fact 5). The proposed job comparison would match chunks and dependencies
   under paired program state.
5. **EOF.** Every row of `w0` precedes EOF (server inventory item 5).
   So at EOF each new chunk that exists is a recipe, or is
   `INITIALIZED` with a `null` reason: a definition, or a chunk that
   its parse or its release initialized (LLP 0161 B7 item 5). No chunk
   at a `b`, `L` or `q` is `PENDING` or `BLOCKED`: the row at each `b`
   and `q` has come, and each chain has run. The sweep acts only on a
   `PENDING` chunk, on a `PENDING_WEAK` chunk when the flag of weak
   thenables is on, and on an `INITIALIZED` chunk with a reason
   (`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1553@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1557@f732f2ad70f3`).
   So it changes no new chunk. A parse after EOF, of a `q` in a React
   job, finds the chunk at each `b`, `L` and `q` of its row. So it
   completes in its parse and never takes the error chunk that
   `getChunk` makes for a missing ID after close (1966). Step 5 of the
   argument of `ST-B` treats the rest.
6. **Extra entries.** As in step 6 of the argument of `ST-M`.

The proposed check would match the kind and step of the root grant
and each grant on a `q`, and each `q` parse step, between `BH` and
the client re-split under the paired sequence.
They can differ between two runs of `BH`. B25 compares two runs of
`BH` only through `≈` of B5.

**Each base.** The proposed `ST-F` transfer considers each base of `MRF`. The candidate cases are:

- `M`: `ST-M` with the additions above. The additions of `ST-X` and
  `ST-B` are vacuous: `M` has no `X` field and no Blob in an outcome.
- `MX`: `ST-X` with the additions above. Those of `ST-B` are vacuous.
- `MX1`: `ST-X` with one field (B24).
- `MB`: `ST-B`.
- `MB1` and `MB1+`: `ST-B` with one field (B24).
- W13: the exact count of B24 for the outline `u` of a return.

The new chunks and the chunks of `B0` are disjoint. The IDs of the
trees are fresh. No node of a tree is reachable from an outcome of a
handle (LLP 0159 B19 item 6, B4). No iterator cell is a holder or a
target of a chunk of the domain of LLP 0161 (LLP 0161 B7 item 1). So a
row at a `b` of a tree reaches no cell and no outline `u`, and a row at
a `b` of an outcome reaches no holder of a tree. Chunk 0 is the one
shared holder: its count adds the base dependencies of `B0` and the
dependencies of the tree fields (fact 6). So the steps for `B0` and
for the trees compose.

**The client run of the re-split.** The proposed transfer to `BH` uses B21–B24, with these client lemmas added for the new work: LLP 0159 B6
(routing, installation, rank composition, the root forms with the late
root grant, and the Promise results), LLP 0159 B12–B17 and B19 (the
slot and release lemma, the outline sites, the group lemma, the
release chain, once-only allocation and the observation), LLP 0161
B1–B7 and B11 for every chunk of its domain, the chunks at `b`, `q`
and `L` included, and LLP 0128 B4 for a Blob that is the whole value
of a chunk. The proposed read comparison uses these cases of B21–B24:

- LLP 0159 B6, B12–B17 and B19 read the pinned client, the IDs, the
  order facts P1–P3, the rank of N6 and U1–U4. The IDs and P1–P3 are
  facts of `w0` by server inventory items 3 and 6. N6 and U2 are facts
  of the input, which `BH` shares with `B` (LLP 0159 B19 item 6). U3
  reads FIFO delivery and that no read fails. The client run of the
  re-split gets `w0` in order, and `w0` has no error row (server
  inventory item 5).
- LLP 0161 B1–B7 and B11 read A1–A7. A1 for the new work is N6 and U2.
  For A2, `w0` has no error row, no Promise of a tree rejects
  (LLP 0159 B19 item 4), and the response is not partial and not
  aborted. In A5 the read, ping, fulfillment and batch service of
  LLP 0159 B8 and B19 is not vacuous here, unlike in B21. For the
  virtual run it enters only as the delivery of every row of `w0`,
  which A5 and SV of B21 give in a completed run of `BH` (server
  inventory item 5).
- LLP 0128 B4 and LLP 0127–0128 B5 for each Blob of a tree read the
  order of its block and stable FIFO delivery, which SI gives.

None of them reads the execution premise of LLP 0156 B12, a ledger
premise, a host write result, a host read schedule, a Promise
fulfillment order on the server or a server state other than the
rows. The proposed transfer uses the candidate word of `B` for the
completing client re-split and compares the LLP 0159 B6 root grant,
delivery on chunk 0 and each `q`, construction counts for Blobs,
Maps and Sets, and the LLP 0159 B7 and B19 observation.

**The route through `D` for the run of `BH`.** The proposed `ST-F` transfer would match `BH` and its client re-split
after paired slices, jobs and EOF. It uses B23 when `B0` has a Blob
leaf, B22 when it has an `X` field without a Blob, and B21 otherwise,
with these readings:

1. **Root grant.** The proposed check expects one `f0` call with
   `v` at a root grant in a form of LLP 0159 B6 (LLP 0161 B5 and B7). It is eager in the fill
   of row 0 when the count of the root is zero at its parse.
   Otherwise it is deferred to the dispatch of the row at a `b`, or of
   the late writer of `B0`, whose chain removes the last dependency of
   the root. Then `f0` runs in a row dispatch, at a step boundary of
   every controller (fact 7). The root does not wait for a `q`,
   because `$@` adds no dependency.
2. **Nodes and counts.** The proposed N, O, NN and S checks use B23, B22 or B21 for
   the corresponding base `B0`. The program makes a
   call on a
   handle only after the root grant, and a late root grant only
   removes schedules (LLP 0159 B6).
3. **L1.** The proposed comparison uses the certified observation of `B` from Server inventory item 7 for completed runs of `BH`. The proposed transfer uses the `EX` obligations of B3, B16 and B17
   with the parse forms of LLP 0159 B6 and B15 for each holder and the
   grant kinds of LLP 0161 B7. React registers only on the cells in
   `C` and on the chunks that a `$@` names, which include each `q` of a
   tree. It never registers on a chunk at a `b` or `L`, on a
   definition or on `u`. A React `then` that first reaches a recipe at
   `q` parses it in a React job, in the late form, deferred when a `b`
   of its group is missing. So React changes only the step of a parse
   and the kind of a grant.
4. **L2.** The proposed check would require one call per React registration
   on `q` with its value in an eager, late or deferred grant
   (LLP 0161 B5 and B7). The candidate `RJ` case is the release chain: a chain calls `createBlob`, `createMap`
   and `createSet`, which run no code of the program or of React
   (fact 8), and then the entries of the arrays. A list has one
   reference and no function (LLP 0161 B2). For chunk 0 the entry is
   `f0`, at the root grant of item 1. For a `q` the entries are the
   React entries `noop`, `onResolution` and `settle` (B3 items 2–4).
   Unlike in B23, chunk 0 can be a holder that waits on a Blob, and
   `f0` can then run inside the dispatch of a row at a `b`. This is a
   form of the root grant of B1.
5. **L3.** The write sites of `WS` that the new work reaches are the
   parse that makes a container, a Blob, a Map or a Set, and the write
   of a slot by a reference (2083), as LLP 0159 B15 claim 5 traces.
   Each holder initializes only after every slot of its value is
   written, and a grant follows the initialization (LLP 0159 B15
   claim 6, allocation of LLP 0161 B7). A Map or Set is made only when
   its list group has no dependency. The proposed check would require those reads of `v` and `q` values
   to see no placeholder. The hint path writes no slot (`RJ-H`
   item 2).
6. **Render capture.** As in B22. A node of a tree is in the reads
   only through `v` and through the value of a `q` that `use` reads.
7. **EOF.** Step 5 of `ST-F` and item 6 of the route of B21.

**Proposed claim.** The B5–B8 transfer to establish concerns `MRFH` with a program of `Π`, `ΠL` or `ΠN`
and `≈` of B5 for the base input, for the container only, under HD,
HN, CD, HL, HE and SIR, with SI when the base input has a Blob, in
addition to the premises above. Take an input `BH` of `MRFH`, a
program, code of `PB` with `T`, and two schedules that complete and
satisfy `RS`, with H1–H3 and `FA` for `ΠN`. The proposed comparison requires equality of the two sampled host observations of the container.

*Explanation.* `ST-F`, the client run of the re-split and the route above
give the root grant, Lemmas N, O, NN and S, L1–L3, site and chunk
delivery, `RJ` and `EX` for the program. The proposed B5 transfer uses `≈` of `B`: the
declared reads of B23, B22 or B21, by the base `B0` as in the route
above,
with the tree fields of the root, the records and arrays by key and
index, the entries of each Map and the members of each Set in
iteration order, the value of each `q` through `use`, and each Blob by
its size and normalized type (LLP 0159 B7 and B19, observation), as
LLP 0156 B16 step 7 carries the observation of `B` to `BH`. The
identity of a node, the bytes of a Blob and the part views are not
declared reads (B5). B6 and B7 hold as they are, with one `render` in
`f0`. Equal sampled host observations would require the proposed B8 transfer. The hint writes
are outside the container (`RJ-H` item 3), the mutation tracking of
the hint path changes no read of a render or a commit, the later React
listeners are inert (`RL`), and HE covers the later host code.

**What B25 does not claim.** The paragraphs of B23 and B24 hold with
`BH` in place of their inputs. In addition, B25 does not claim that two
runs of `BH` have the same kind or step of the root grant or of a grant
on a `q`, the same row that completes a group, the same parse step of
a `q`, the same order of the release chains, the same time of a Blob,
Map or Set construction, the same Promise fulfillment order, flush
cuts or host read schedule on the server, or the same buffers and
offsets of the part views. It claims no equality at a node other than
`f0`, so none for the ordinals of the later calls, and no read outside
B5. It does not claim that `BH` is in `D`, a replay of the erased run,
or any host effect of a hint.

**Limits.** Each names its first missing obligation.

- **The inputs of LLP 0159 outside `MRF` with hints.** As in LLP 0159
  B10 and the list beyond its B19. B26 covers the long texts of `MRL`
  of LLP 0159 B20, without hints in `D` and with hints as `MRLH`, and
  B27 the `undefined` slots of `MRU` of LLP 0159 B21 in the same way,
  as `MRUH` with hints, B28 the special numbers of `MRS` of
  LLP 0159 B22, as `MRSH` with hints, and B29 the special-number keys
  and members of `MRK` of LLP 0159 B23, as `MRKH` with hints.
- **Other hint sites.** A hint in the host read code of a Blob of a
  tree, in the executor or a reaction of a Promise of a tree, or in a
  generator after its first suspension, as in the limits of LLP 0156
  B16. A hint in the method function of an `X` field and a field `h`,
  as in the limits of LLP 0156 B14.
- **Shared Blobs, failed or canceled reads, abort, `File` and
  subclasses.** As in LLP 0158 B10.
- **Input that a host writes, detaches or transfers.** As in the
  limits of B23.
- **Reads of identity, Blob bytes and the own keys of a record that
  B41 does not admit.** L4, as in B10.
- **The other limits of B24.**

<a id="b26-long-text-leaves-mrl-in-d-and-mrlh-with-hints"></a>

### B26: Long-text leaves: `MRL` as a candidate for `D`, and `MRLH` with hints

Prose-only. B1 and B25 take `MRF`. This section widens both to the
long-text leaves of `MRL` of LLP 0159 B20. Part 1 proposes including the hint-free
inputs of `MRL` over the bases of B1 in `D`, and considers the reads of
B3–B8, B16 and B17 for the long-text slots. Part 2 proposes a container comparison for the class
`MRLH` of LLP 0156 B17, through `ST-F` with the text
chunks added. No model result is a premise. No model run checks `MRL`
or `MRLH`.

**Part 1: Proposed inclusion of `MRL` in `D`.** Let `B` be an input of `MRL` whose base
input is one of the bases of B1, with the premises of LLP 0159 B20.
The proposed comparison checks the B3–B8 prerequisites for `B`:

1. **Base of LLP 0159.** LLP 0159 B20 gives B2–B9 for `MRL` in the
   pinned build with the ledger flag on and no authored ledger use,
   with the certified observation of its B7 with the additions of its
   B12–B14, B17, B19 and B20. A long text decodes to the same string
   by the leaf rule of LLP 0107 for text.
2. **Chunk delivery.** LLP 0161 B13 reads LLP 0161 B1–B11 for every
   input of `MRL`. Each text chunk `t` is outside its domain: it is
   `INITIALIZED` with `ℓ` and the reason `null` before its first
   reader, it has no list, and it changes no other chunk.
3. **Site delivery.** The long-text step reads only its slot, the
   taint registry, the row size, the two counters and the host byte
   length, and a string gets no dedupe entry (LLP 0159 B20, isolation).
   So no new work reads or writes a controller or a value of a handle,
   and each iterator site of `B` is a site of LLP 0160 B1 items 2–4,
   with LLP 0160 B11 for `MX1`, as in B1.
4. **Family lemmas.** The base input of `B` is a base input of B1, with
   its own family lemmas.

The proposed transfer would include these inputs in `D`. The arguments in B3–B8, B16 and B17
read an input of `D` only through these prerequisites, the parse
forms and the slot lemma of LLP 0159 B6 and B15, and the client.
These are the readings for the long-text slots:

- **B2 and B3.** A chunk `t` is internal-only (LLP 0161 B13), so it is
  never an operand of `use` and React never registers on it. A `q`
  whose whole result is a long text is named by one `$@`, so it is an
  admitted chunk, and `use` returns its value, the string, after
  `'fulfilled'` (B3). Its parse makes no handler and ends
  `INITIALIZED`, so each grant on it is eager or late (LLP 0161 B13).
  A holder whose long texts sit in slots can still wait on its Blob
  and list uses. So a grant on the root, or on a `q` with a record or
  array result, takes the forms of B25. `RJ` does not change: the
  dispatch of a `T` row calls no function. `EX` reads the parse forms
  of LLP 0159 B6 and B15 for each holder. A long text adds no
  dependency, so these forms are those of the same holder with each
  long text present at the parse.
- **B4.** The slot of a long text is written by the parse that makes
  its container, the first write site of `WS`. The value of a `q`
  whose whole result is a long text is written once. A string has no
  slot. The marker
  `"$t"` is a readiness edge to a chunk that is `INITIALIZED` at the
  parse (LLP 0161 B13), so `t` is settled before every holder that
  reads it.
- **B5.** A long text is a string. So it is read by the rows of the
  table for a scalar: `typeof` gives `string`, and equality with a
  literal, concatenation and use as text are by code units, under the
  leaf rule of LLP 0107 for text. A long-text Map key is used as text
  because `typeof` gives `string`. A long-text Set member is read as
  a member. No new read is declared.
- **B6–B8.** A text child of B2 item 7 can be a long text from a
  declared read. The derivation and the commit argument read only
  that it is a string.
- **B16 and B17.** The nodes of `ΠL` and `ΠN` act only on chunk 0 and
  on iterator sites, and they read `v` only by declared reads. Those cases supply the proposed B16 and B17 transfer.

The proposed B8, B16 and B17 extension concerns inputs of `D` and assumes the proposed inclusion of `MRL`. Each input of `MRF` is an input of `MRL` with no long text,
so Part 1 changes no earlier result.

**Part 2: the class `MRLH`.** An input `BH` of `MRLH` (LLP 0156 B17)
has a base input `B` of `MRL`, and `B` has the base input `B0`. Take
the premises of B25 with `MRL` in place of `MRF`:

- the premises of `MRL` for `B`: those of LLP 0159 B20, items 1–5 of
  that section with the realm, the host and the bound `AT` among them,
  over the premises of `MRF` that B25 takes;
- the premise of no authored ledger use of LLP 0156 B12, with EH,
  KH1–KH5 and KR as LLP 0156 B17 reads them;
- the family premises of B1 for `B`, with SV read as the service of
  LLP 0159 B8, B19 and B20, and A1–A7 of LLP 0161 B1 read as
  LLP 0161 B13 reads them;
- SIR of B21, and SI of B23 when `B` has a Blob, with SIP for each part
  row of each Blob;
- HD, HN, CD, HL and HE of B11.

The profile, the client and the programs are those of B25. The comparison assumes the proposed inclusion of `B` in `D` from Part 1.

**Actual and erased.** As in B25, with LLP 0156 B17 in place of
LLP 0156 B16. `BH` is not claimed to be in `D`. The server facts of the
run of `BH` come from LLP 0156 B17 only. The erased object is the word
`w0` of a completed run of `BH` and the client run of its re-split, a
virtual run. B26 does not claim that a run of `B` produces `w0`, that
the two runs reserve the same IDs `t` in the same jobs, or that they
have the same host write results, host read schedule, Promise
fulfillment order or flush cuts.

**The server inventory.** The proposed server comparison uses B25 items 1–7 for `BH` as
read in LLP 0156 B17, with these readings for the long texts:

- **Item 1.** The long-text step makes no task, no ping and no flush,
  so every hint call still runs in the root task (LLP 0156 B17
  step 1).
- **Item 3.** The runs of `BH` and `B` push the same text pairs, with
  the same IDs and units, at the same places of the regular queue, and
  P4 of LLP 0159 B20 holds in the run of `BH`: each pair precedes the
  row of its holder (LLP 0156 B17 step 3).
- **Item 4.** The new rows include the text pairs: a hex ID, a colon,
  the tag `T`, a hex length, a comma and exactly `Lℓ` bytes. No hint
  row falls inside a pair, under every flush cut and every false write
  (LLP 0156 B17 steps 4 and 5).
- **Item 5.** When the response closes, every pair is written
  (LLP 0156 B17 step 5).
- **Item 6.** The certificate of `w0` also uses P4. Each pair is
  adjacent in `w0`. A pair is never an empty length row, so the empty
  length rows and their successors are those of B25 item 6
  (LLP 0156 B17 step 6).
- **Item 7.** The certified observation of `B` has the leaf rule of
  LLP 0159 B20 (LLP 0156 B17 step 7).

**The text chunks on the client.** These facts add to facts 1–9 of
B25. Each reads only the program state and the bytes of the row that
it completes.

10. **The text pair.** The row state reads the hex ID up to the colon,
    the tag `T` and the hex length up to the comma, and then exactly
    `Lℓ` bytes (LLP 0159 B20). A pair that spans input chunks is kept
    as views of the earlier chunks, which the string decoder reads only
    at the completion of the row (stable receipt of B21). So under SIR
    the run of `BH` decodes the bytes of the pair in `w0`, and the
    client run of the re-split decodes the same bytes from its fresh
    slices. In both runs the row is `ℓ`. `resolveText` makes chunk `t`
    `INITIALIZED` with `ℓ` and the reason `null`, and calls nothing
    (LLP 0161 B13). So the completion of a pair writes only its own new
    chunk, which has no array, as a text definition of the ordinary
    part does in step 2 of the argument of `ST-M`.
11. **The use of `"$t"`.** The marker is read in the one parse of its
    holder. In both runs chunk `t` is `INITIALIZED` at that parse,
    because its pair precedes the holder row in `w0` (item 3) and both
    runs complete the rows of `w0` in order. `getOutlinedModel` returns
    `ℓ` and adds no dependency, no reference and no entry (LLP 0161
    B13). So the count of fact 6 of B25 does not change: a long text
    adds no dependency at its holder.
12. **Holder kinds and reads.** For holder 0 a long text is a field
    of the root record or a slot below it. For a holder `L` it is an
    index of the list or of a pair, a Map key included, and the
    constructors of fact 8 get the filled list. For a holder `q` it is
    a slot of the result, or the whole result, with the row `q:"$t"`,
    whose parse completes with `ℓ`. In each case the slot gets a
    string, and the test of the element tag at index 0 is false
    (LLP 0159 B20, the text use). A long text of the ordinary part of
    `B0` is a text definition of `ST-M`.

**Program state.** The program state of B25, with these parts added:
each chunk `t` that exists, with its status `INITIALIZED`, its value
`ℓ` and its reason `null`; and each long text in a slot of a decoded
tree or as the value of a `q`. A string is compared by its code units.

**Proposed `ST-F` transfer for `MRLH`.** The proposed transfer of `ST-F` from B25 concerns completed runs of an input `BH` of `MRLH`, with the program state above. The proposed check also compares installations at each `t` per slice.

*Explanation.* The argument of `ST-F` in B25, with these additions.

1. **Base.** Before slice 1 no chunk `t` exists.
2. **A slice.** The completion of a pair writes only chunk `t`
   (fact 10). A parse of a holder revives each `"$t"` by fact 11, with
   chunk `t` in the program state. The proposed check would match effects under paired pre-completion state. No hint row is inside a pair (server inventory item 4), so
   both runs complete each pair in the same slice, by item 6 of the
   server inventory of B21. The parser row state of a pair can differ
   between the splits. Only the parse of the next bytes reads it, as
   in step 2 of the argument of `ST-M`.
3. **Empty length rows.** A pair is never an empty length row, so
   step 3 of the argument in B25 is unchanged.
4. **A job.** A `then` of React on a recipe at a `q` whose row holds
   `"$t"` parses it in that job and finds chunk `t`. The proposed parse comparison checks equal values under paired state.
5. **EOF.** Every pair of `w0` precedes EOF (server inventory
   item 5). So at EOF each chunk `t` is `INITIALIZED` with the reason
   `null`. The sweep acts only on a `PENDING` chunk, on a
   `PENDING_WEAK` chunk when the flag of weak thenables is on, and on
   an `INITIALIZED` chunk with a reason
   (`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1553@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1557@f732f2ad70f3`).
   So it changes no chunk `t`. A parse after EOF finds chunk `t`, so it
   never takes the error chunk that `getChunk` makes for a missing ID
   after close
   (`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`).
   Step 5 of the argument in B25 treats the rest.

**Each base.** As in B25. The chunks `t` are disjoint from the chunks
of `B0` and from the other chunks of the trees, because their IDs are
fresh (bound `AT`).

**The client run of the re-split.** The proposed transfer uses B25 with
LLP 0159 B20 and LLP 0161 B13 added to the client lemmas. It would compare these cases for the virtual run:

- LLP 0159 B20 reads P4, the adjacency of each pair, the row state and
  the stable in-order delivery of LLP 0126 B3. P4 and the adjacency
  are facts of `w0` (server inventory items 3, 4 and 6). The client run
  of the re-split gets `w0` in order, in fresh slices that no code
  writes, detaches or transfers.
- LLP 0161 B13 reads A1–A7 for `MRL`. A5 enters only as the delivery of
  every pair of `w0` before the row of its holder, which items 3 and 5
  give.

None of them reads a host write result, a server schedule or a server
state other than the rows. The proposed comparison treats the completing client re-split as a
run of the candidate word of `B`.

**The route through `D` for the run of `BH`.** The proposed transfer uses the B25 route with these readings:

1. **Root grant.** A `"$t"` adds no dependency to the root, so the
   form of the root grant is that of B25 item 1.
2. **Nodes and counts.** As in B25 item 2.
3. **L1.** Server inventory item 7 gives the certified observation of
   `B`, with the leaf rule of LLP 0159 B20. React never registers on a
   chunk `t`. A grant on a `q` whose whole result is a long text is
   eager or late. A holder with long texts in its slots keeps its other
   dependencies, so its grant can still be deferred, as in B25.
4. **L2.** The proposed `RJ` check uses the `T` case, which makes no call
   and starts no chain (LLP 0161 B13).
5. **L3.** A long-text slot is written by the parse that makes its
   container, and it never holds a placeholder, because its marker
   never waits (fact 11).
6. **Render capture.** As in B25 item 6. A long text is in the reads
   only as a string of `v` or of the value of a `q`.
7. **EOF.** Step 5 above and B25 item 7.

**Proposed claim.** The B5–B8 transfer to establish concerns `MRLH` with a program of `Π`, `ΠL` or `ΠN`
and `≈` of B5 for the base input, for the container only, under the
premises of Part 2. Take an input `BH` of `MRLH`, a program, code of
`PB` with `T`, and two schedules that complete and satisfy `RS`, with
H1–H3 and `FA` for `ΠN`. The proposed comparison checks equal sampled host observations
of the container.

*Explanation.* `ST-F` for `MRLH`, the client run of the re-split and the
route above supply cases for the proposed root grant, N, O, NN and S,
L1–L3, site and chunk delivery, `RJ` and `EX` checks. The proposed B5 transfer uses `≈`
of `B` as in B25, with each long text compared by its code units, as
LLP 0156 B17 step 7 carries the observation of `B` to `BH`. The proposed B6–B8 transfer targets equality of sampled host observations, with the hint writes
outside the container as in B25.

**What B26 does not claim.** The paragraphs of B25 hold with `BH` in
place of its input. In addition, B26 does not claim that two runs
reserve the same ID `t` for a slot, that a pair has the same byte
partition or kept views in two runs, or the time of a decode. It does
not claim that `BH` is in `D`, a replay of the erased run, or any host
effect of a hint.

**Limits.** Each names its first missing obligation.

- **Inputs outside `MRL`.** As in the list beyond B20 of LLP 0159: a
  long string with a lone surrogate, a long string above the bounds
  of item 5 of that section, the leaves of LLP 0107 other than
  `undefined`, and the other cases beyond B19.
- **`undefined` of `MRU` (LLP 0159 B21).** B27 proposes including the hint-free
  inputs of `MRU` in `D` and proposes a container comparison for `MRUH` of LLP 0156 B18.
- **Other hint sites and the other limits.** As in the limits of B25.

<a id="b27-undefined-slots-mru-in-d-and-mruh-with-hints"></a>

### B27: `undefined` slots: `MRU` as a candidate for `D`, and `MRUH` with hints

Prose-only. B26 takes `MRL`. This section widens B26 to the
`undefined` slots of `MRU` of LLP 0159 B21. Part 1 proposes including the hint-free
inputs of `MRU` over the bases of B1 in `D`, and considers the reads of
B3–B8, B16 and B17 for the `undefined` slots and for the record fields
that the revival deletes. Part 2 proposes a container comparison for the class `MRUH` of
LLP 0156 B18 to the container, through `ST-F` with the `undefined`
slots read. No model result is a premise. No model run checks `MRU`
or `MRUH`.

**Part 1: Proposed inclusion of `MRU` in `D`.** Let `B` be an input of `MRU` whose base
input is one of the bases of B1, with the premises of LLP 0159 B21.
The proposed transfer checks these B3–B8 prerequisites for `B`:

1. **Base of LLP 0159.** LLP 0159 B21 gives B2–B9 for `MRU` in the
   pinned build with the ledger flag on and no authored ledger use,
   with the certified observation of its B7 with the additions of its
   B12–B14, B17 and B19–B21. R-087 applies only to own enumerable
   string-keyed `undefined` fields of plain records. The proposed comparison would check equal deletions and completed
   decodes without a projection between the two observations.
2. **Chunk delivery.** LLP 0161 B14 reads LLP 0161 B1–B11 for every
   input of `MRU`. The marker adds no chunk, edge, entry or reference,
   and a chunk `q` whose whole result is `undefined` is in the domain
   with the value `undefined`.
3. **Site delivery.** The `undefined` step reads only its slot and the
   length of its key, writes only the task model, the row size and a
   slot of the server copy, and gets no dedupe entry (LLP 0159 B21,
   LLP 0156 B18 step 3). So no new work reads or writes a controller
   or a value of a handle, and each iterator site of `B` is a site of
   LLP 0160 B1 items 2–4, with LLP 0160 B11 for `MX1`, as in B1.
4. **Family lemmas.** The base input of `B` is a base input of B1, with
   its own family lemmas.

The proposed transfer would include these inputs in `D`. The arguments in B3–B8, B16 and B17
read an input of `D` only through these prerequisites, the parse
forms and the slot lemma of LLP 0159 B6 and B15, and the client.
These are the readings for the `undefined` slots:

- **B2 and B3.** The marker names no chunk, so it is never an operand
  of `use`, and React registers on no chunk for it. A `q` whose whole
  result is `undefined` is named by one `$@`, so it is an admitted
  chunk, and `use` returns its value, `undefined`, after
  `'fulfilled'` (B3 item 1). Its parse makes no handler and ends
  `INITIALIZED`, so each grant on it is eager or late (LLP 0161 B14).
  A holder with `undefined` slots, the root, a `q` with a record or
  array result, or an `L`, keeps its Blob and list uses. So a grant on
  the root, or on such a `q`, takes the forms of B25 and can be
  deferred. `RJ` does not change: the row `q:"$undefined"` is a model
  row at `q`, and its fill and dispatch are those of fact 5 of B25.
  `EX` reads the parse forms of LLP 0159 B6 and B15 for each holder.
  The marker adds no dependency, and the deletion is a step of the one
  parse of the holder, so these forms are those of the same holder with
  each `undefined` slot present at the parse.
- **B4.** An `undefined` array index, pair index or Set member is
  written by the parse that makes its container, the first write site
  of `WS`. A deleted record field has no slot after that parse, and no
  later write site writes its key: a fill writes only its own slot,
  and a slot that waits holds `null`, not `undefined` (LLP 0161 B14).
  The value of a `q` whose whole result is `undefined` is written
  once, when the chunk is initialized.
- **B5.** No new read is declared. The rows of B5 read the new values
  in these ways:
  - **A deleted field.** Take `x.k` on a decoded record where the
    authored value at `k` is `undefined`. The decoded record has no
    own field `k` (LLP 0159 B21, 6551), in both runs. So the row of
    B5 for a key that is not an own field applies: each run reads the
    unmodified `%Object.prototype%` of its client realm (A3), and
    `OP` of B42 makes the two reads agree. The value is `undefined`
    only when `%Object.prototype%` has no property `k`. LLP 0107 excludes only
    colons, the empty key and the special model and revival fields,
    so keys such as `constructor`, `toString`, `valueOf` and
    `hasOwnProperty` are admitted, and for them the read gives an
    intrinsic function. The congruence is between the two decoded
    runs. B27 does not claim that the read gives `undefined` or the
    authored value.
  - **An inherited intrinsic.** The agreement of the two reads comes
    from A3 and `OP` of B42, not from `≈`, so it does not make the
    intrinsic a decoded value. The two runs give built-in functions of
    their own realms, which are not SameValue when the realms differ
    (B42). B2 limits its uses: text is a string or `String(n)` of a
    number (item 7), an operand of `use` is an admitted chunk
    (item 5), and a traversal goes over an array, a Map, a Set, `C` or
    a literal list (item 6). So the intrinsic is never text, an
    operand or a traversed value. The kind tests of B5 give the same
    result in both runs under A3, IN and `OP` (B42 fact 6). No other
    row of B5 takes a function.
  - **An `undefined` value.** A declared read gives `undefined` at a
    kept slot, at a key with no inherited property, or as the value
    of a `q` whose whole result is `undefined`. `undefined` is a leaf
    of LLP 0107 with the leaf rule SameValue. `typeof` gives
    `'undefined'`, and `x === null`, `Array.isArray(x)` and
    `instanceof` give `false`, in both runs. A comparison with a
    literal is by SameValue. B2 item 7 takes no `undefined`, so it is
    never text. `x.k` on `undefined` throws, so `T` excludes that read:
    a component reads the value of such a `q` only by the kind tests
    and comparisons with literals.
  - **Arrays and collections.** An `undefined` array index is an own
    element, so the array stays dense, and `a.length` and `a[i]` read
    the authored length and `undefined` in both runs. An `undefined`
    Map key has `typeof` `'undefined'`, so it is never used as text.
    The entries of a Map and the members of a Set keep `undefined` in
    iteration order (LLP 0159 B21).
  - **Presence.** B27 declares no presence read. B41 adds `k in x`,
    `Object.hasOwn(x, k)` and `Object.keys(x)`. They read the decoded
    record, and both runs delete the same fields. So a deleted field
    is not an own key in either run, and `in` gives the same inherited
    presence in both runs under `OP` of B42. B42 adds `x[k]`, which
    gives `undefined` at a deleted key only when it is missing on the
    prototype. B43 adds `Object.values(x)` of an ordered record,
    which holds no deleted field in either run, and B44 adds
    `Object.entries(x)`, which holds no pair of a deleted field, and B45
    adds `Object.getOwnPropertyNames(x)` and `Reflect.ownKeys(x)`, which
    hold no deleted key. They do not tell `{}`
    from `{k: undefined}` (R-087).
- **B6–B8.** The derivation and the commit argument read the new
  values only through the reads above. A text child of B2 item 7 is
  never `undefined` or an inherited intrinsic.
- **B16 and B17.** The nodes of `ΠL` and `ΠN` act only on chunk 0 and
  on iterator sites, and they read `v` only by declared reads. These cases supply the proposed B16 and B17 transfer.

The proposed B8, B16 and B17 extension concerns inputs of `D` and assumes the proposed inclusion of `MRU`. Each input of `MRL` is an input of `MRU` with no `undefined`
slot, so Part 1 changes no earlier result.

**Part 2: the class `MRUH`.** An input `BH` of `MRUH` (LLP 0156 B18)
has a base input `B` of `MRU`, and `B` has the base input `B0`. Take
the premises of B26 with `MRU` in place of `MRL`:

- the premises of `MRU` for `B`: those of LLP 0159 B21, items 1–4 of
  that section, over the premises of `MRL` that B26 takes;
- the premise of no authored ledger use of LLP 0156 B12, with EH,
  KH1–KH5 and KR as LLP 0156 B18 reads them;
- the family premises of B1 for `B`, with SV read as the service of
  LLP 0159 B8 and B19–B21, and A1–A7 of LLP 0161 B1 read as
  LLP 0161 B14 reads them;
- SIR of B21, and SI of B23 when `B` has a Blob, with SIP for each part
  row of each Blob;
- HD, HN, CD, HL and HE of B11.

The profile, the client and the programs are those of B25. The comparison assumes the proposed inclusion of `B` in `D` from Part 1.

**Actual and erased.** As in B26, with LLP 0156 B18 in place of
LLP 0156 B17. `BH` is not claimed to be in `D`. The server facts of the
run of `BH` come from LLP 0156 B18 only. The erased object is the word
`w0` of a completed run of `BH` and the client run of its re-split, a
virtual run. B27 does not claim that a run of `B` produces `w0`, or
that the two runs have the same IDs, host write results, host read
schedule, Promise fulfillment order or flush cuts.

**The server inventory.** The proposed server transfer uses B26 items 1–7 for `BH`, as read
in LLP 0156 B18, with these readings for the `undefined`
slots:

- **Item 1.** The `undefined` step makes no task, no ping and no
  flush, so every hint call still runs in the root task (LLP 0156 B18
  step 1).
- **Item 3.** The runs of `BH` and `B` push the same rows, with
  `"$undefined"` at the same slots of the same holder rows, and the
  row `q:"$undefined"` in the retry of each `q` whose whole result is
  `undefined`. The step adds no ID, no pending unit, no row and no
  pair (LLP 0156 B18 step 3).
- **Item 4.** The step adds no row kind. The row `q:"$undefined"` is
  an untagged model row with a hex ID and a colon (LLP 0156 B18
  step 4).
- **Items 5 and 6.** As in B26. The step adds no empty length row
  (LLP 0156 B18 steps 5 and 6).
- **Item 7.** The certified observation of `B` has the leaf rule of
  LLP 0159 B21, with R-087 only at plain-record fields (LLP 0156 B18
  step 7).

**The `undefined` slots on the client.** These facts add to facts 1–12
of B25 and B26. Each reads only the program state and the bytes of
the row that it completes.

13. **The marker.** The marker is read in the one parse of its
    holder. Case `u` returns `undefined` with no chunk lookup, no
    handler, no dependency, no reference and no entry
    (`Source packages/react-client/src/ReactFlightClient.js:3243@f732f2ad70f3`).
    So the count of fact 6 of B25 does not change: the marker adds no
    dependency at its holder.
14. **The revival.** In the same parse the plain-record branch deletes
    the field
    (`Source packages/react-client/src/ReactFlightClient.js:6551@f732f2ad70f3`),
    and the array branch writes `undefined` back to the index of an
    array, a list or a pair (6515). Both write the fresh value that
    `JSON.parse` made for the row, before the holder is initialized and
    before a reference fills a slot of it, and they call nothing. The proposed comparison would check the same deletions and indices
    kept under paired prior state and row bytes. A fill writes only its own
    slot, which holds `null` while it waits, so no fill writes a
    deleted key (LLP 0161 B14). The test of the element tag at index 0
    is false (LLP 0159 B21).
15. **The row at `q` with an `undefined` result.** Fact 5 of B25 holds:
    the fill keeps a recipe, or resolves the chunk in place and parses
    it at once. The parse revives the root at the empty key to
    `undefined` and deletes nothing (6507). It makes no handler, so the
    chunk ends `INITIALIZED` with the value `undefined` and the reason
    `null` (1232, 2016). Its wake passes `undefined` to the entries of
    React.

**Program state.** The program state of B26, with these parts added:
each `undefined` slot of a decoded tree that is kept, each record of a
decoded tree without its deleted fields, and each chunk `q` with the
value `undefined`. `undefined` is compared by SameValue, and a record
by its own fields.

**Proposed `ST-F` transfer for `MRUH`.** The proposed transfer of `ST-F` from B25 concerns completed runs of an input `BH` of `MRUH`, with the program state above. The proposed slice comparison also checks deletions and `undefined`
writes.

*Explanation.* The argument of `ST-F` in B26, with these additions.

1. **Base.** The marker makes no chunk, so step 1 of B26 is unchanged.
2. **A slice.** A parse of a holder revives each marker by facts 13
   and 14, and the completion of a row at `q` with an `undefined`
   result is that of fact 15. Each of these reads only the program
   state and the bytes of the row. The proposed check would match completion effects under paired
   prior state. A hint row changes none of this.
3. **Empty length rows.** The step adds none, so step 3 of B26 is
   unchanged.
4. **A job.** A `then` of React on a recipe at a `q` whose row holds
   the marker, or whose whole result is `undefined`, parses it in that
   job by facts 13–15. The proposed job check compares parse values and grants under
   paired state.
5. **EOF.** A chunk `q` with the value `undefined` is `INITIALIZED`
   with the reason `null`, so the sweep does not change it
   (`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1553@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1557@f732f2ad70f3`).
   The marker names no ID, so a parse after EOF looks up no chunk for
   it. Step 5 of B26 treats the rest.

**Each base.** As in B25. The step adds no chunk, so the chunks of the
trees and of `B0` stay disjoint as in B25 and B26.

**The client run of the re-split.** The proposed transfer uses B26 with
LLP 0159 B21 and LLP 0161 B14 added to the client lemmas. It would compare these cases for the virtual run:

- LLP 0159 B21 reads the pinned client and the rows. The rows are
  facts of `w0` (server inventory item 3), and the client run of the
  re-split gets `w0` in order.
- LLP 0161 B14 reads A1–A7 for `MRU`. A5 enters only as the delivery of
  every row of `w0`, which item 5 gives.

None of them reads a host write result, a server schedule or a server
state other than the rows. The proposed comparison treats the completing client re-split as a
run of the candidate word of `B`.

**The route through `D` for the run of `BH`.** The proposed transfer uses B26 with these readings:

1. **Root grant.** The marker adds no dependency to the root, so the
   form of the root grant is that of B25 item 1.
2. **Nodes and counts.** As in B25 item 2.
3. **L1.** Server inventory item 7 gives the certified observation of
   `B`, with the leaf rule of LLP 0159 B21. A grant on a `q` whose
   whole result is `undefined` is eager or late. A holder with
   `undefined` slots keeps its other dependencies, so its grant can
   still be deferred, as in B25.
4. **L2.** The proposed `RJ` check uses B25 item 4. A grant on a `q` with the
   value `undefined` calls the React entries with `undefined`.
5. **L3.** A kept `undefined` slot is written by the parse that makes
   its container. A deleted field is never written. The value of a `q`
   whose whole result is `undefined` is written once, at its
   initialization (fact 15). The proposed check would require that reads see no placeholder.
6. **Render capture.** As in B25 item 6. `undefined` and an inherited
   value are in the reads only through the declared reads of Part 1.
7. **EOF.** Step 5 above and B25 item 7.

**Proposed claim.** The B5–B8 transfer to establish concerns `MRUH` with a program of `Π`, `ΠL` or `ΠN`
and `≈` of B5 for the base input, for the container only, under the
premises of Part 2. Take an input `BH` of `MRUH`, a program, code of
`PB` with `T`, and two schedules that complete and satisfy `RS`, with
H1–H3 and `FA` for `ΠN`. The proposed comparison checks equal sampled host observations of
the container.

*Explanation.* `ST-F` for `MRUH`, the client run of the re-split and the
route above supply cases for the proposed root grant, N, O, NN and S,
L1–L3, site and chunk delivery, `RJ` and `EX` checks. The proposed B5 transfer uses `≈`
of `B` as in B25, with the readings of Part 1: `undefined` compared by
SameValue, and each deleted field absent in both runs, where a read
at its key reads the unmodified `%Object.prototype%` of each run,
under `OP` of B42. LLP 0156 B18 step 7 carries the observation of `B`
to `BH`. The proposed B6–B8 transfer targets equality of sampled host observations, with the
hint writes outside the container as in B25.

**What B27 does not claim.** The paragraphs of B26 hold with `BH` in
place of its input. In addition, B27 does not claim that a read at a
deleted key gives `undefined` or the authored value, that a program
may render or traverse an inherited value, that `{}` and
`{k: undefined}` give the same rows, or any result for an array hole.
It does not claim that `BH` is in `D`, a replay of the erased run, or
any host effect of a hint.

**Limits.** Each names its first missing obligation.

- **Inputs outside `MRU`.** As in the list beyond B21 of LLP 0159. An
  array hole is first: it needs an observation rule for holes. An
  `undefined` field of a record that is not a plain record, an
  accessor, a symbol key or a non-enumerable field needs the premises
  of LLP 0159 B12 item 2. The leaves of LLP 0107 other than `undefined`
  and the other cases beyond B20 are as in the limits of B26. B28 proposes including the special numbers of `MRS` of LLP 0159 B22 in `D` and proposes a container comparison for `MRSH` of LLP 0156 B19, and B29 those of `MRK` of LLP 0159 B23 and
  `MRKH` of LLP 0156 B20.
- **Reads of presence.** The presence reads that B41 does not admit:
  L4, as in B10.
- **Other hint sites and the other limits.** As in the limits of B25.

<a id="b28-special-numbers-mrs-in-d-and-mrsh-with-hints"></a>

### B28: Special numbers: `MRS` as a candidate for `D`, and `MRSH` with hints

Prose-only. B27 takes `MRU`. This section widens B27 to the special
numbers of `MRS` of LLP 0159 B22: negative zero, `NaN`, `Infinity` and
`-Infinity` at the value positions of the trees, which are the fields
of `R`, the values at record keys, array indices, Map values and whole
Promise results. Part 1 proposes including the hint-free inputs of `MRS` over the
bases of B1 in `D` and considers the reads of B3–B8, B16 and B17 for the
special numbers, with the text of B2 item 7 and the comparisons with
literals. Part 2 proposes a container comparison for the class `MRSH` of LLP 0156 B19, through `ST-F` with the special numbers read. No model
result is a premise. No model run checks `MRS` or `MRSH`.

**Part 1: Proposed inclusion of `MRS` in `D`.** Let `B` be an input of `MRS` whose base
input is one of the bases of B1, with the premises of LLP 0159 B22.
The proposed transfer checks these B3–B8 prerequisites for `B`:

1. **Base of LLP 0159.** LLP 0159 B22 gives B2–B9 for `MRS` in the
   pinned build with the ledger flag on and no authored ledger use,
   with the certified observation of its B7 with the additions of its
   B12–B14, B17 and B19–B22. Each special number is compared by
   SameValue. The proposed comparison would check equal completed decodes without
   a projection between the two observations.
2. **Chunk delivery.** LLP 0161 B15 reads LLP 0161 B1–B11 for every
   input of `MRS`. The marker adds no chunk, edge, entry or reference,
   no field is deleted, and a chunk `q` whose whole result is a special
   number is in the domain with that value.
3. **Site delivery.** The special-number step reads only its slot and
   the length of its key, writes only the task model, the row size and
   a slot of the server copy, and gets no dedupe entry (LLP 0159 B22,
   LLP 0156 B19 step 3). So no new work reads or writes a controller
   or a value of a handle, and each iterator site of `B` is a site of
   LLP 0160 B1 items 2–4, with LLP 0160 B11 for `MX1`, as in B1.
4. **Family lemmas.** The base input of `B` is a base input of B1, with
   its own family lemmas.

The proposed transfer would include these inputs in `D`. The arguments in B3–B8, B16 and B17
read an input of `D` only through these prerequisites, the parse
forms and the slot lemma of LLP 0159 B6 and B15, and the client.
These are the readings for the special numbers:

- **B2 and B3.** The marker names no chunk, so it is never an operand
  of `use`, and React registers on no chunk for it. A `q` whose whole
  result is a special number is named by one `$@`, so it is an
  admitted chunk, and `use` returns its value after `'fulfilled'`
  (B3 item 1). Its parse makes no handler and ends `INITIALIZED`, so
  each grant on it is eager or late (LLP 0161 B15). A holder with
  special-number slots, the root, a `q` with a record or array result,
  or an `L`, keeps its Blob and list uses. So a grant on the root, or
  on such a `q`, takes the forms of B25 and can be deferred. `RJ` does
  not change: the row at a `q` whose whole result is a special number
  is a model row at `q`, and its fill and dispatch are those of fact 5
  of B25. `EX` reads the parse forms of LLP 0159 B6 and B15 for each
  holder. The marker adds no dependency, and the write back is a step
  of the one parse of the holder, so these forms are those of the same
  holder with each special number present at the parse.
- **B4.** A special-number field, array index or Map value is written
  by the parse that makes its container, the first write site of `WS`.
  No later write site writes it: a fill writes only its own slot, and
  a slot that waits holds `null` (LLP 0161 B15). The value of a `q`
  whose whole result is a special number is written once, when the
  chunk is initialized.
- **B5.** No new read is declared. The proposed read comparison would match each special number by
  SameValue using the marker cases of LLP 0159 B22. The rows of B5 read them in these
  ways:
  - **Kind tests.** If the proposed correspondence matches numeric
    values at these sites, `typeof` would give `'number'` and the
    other three kind tests would give `false` in both runs.
  - **A comparison with a literal.** The row of B5 compares a scalar
    with a literal. The result is a function of the two operands, and
    the proposed correspondence would match the operands in both runs.
    That would yield the same result for each comparison operator. The result of strict
    equality is not SameValue: negative zero is strictly equal to `0`,
    and `NaN` is not strictly equal to `NaN`. The B28 comparison targets equality of results across runs.
  - **Text.** B2 item 7 admits `String(n)` of a number from a declared
    read. Under the proposed match on numeric inputs, `String` would
    yield the same text in both runs. B28 does not claim that this text
    tells a special number from another number.
  - **Records.** The revival writes the field back without deleting it (LLP 0159
    B22, 6548). This is the source case for matching the two own-field
    reads of `x.k` without consulting `Object.prototype`.
  - **Arrays and Maps.** A special-number index is an own element, so
    the array stays dense. The proposed comparison targets the authored
    length and a SameValue number at corresponding indices. A Map value is read in
    the iteration order of the entries. No Map key and no Set member is
    a special number (LLP 0159 B22 item 2), so the text rule for Map
    keys and the reads of Set members see only the keys and members
    of B27.
  - **No other read.** The row `x.k` of B5 is a read on a record, so a
    property read on a number is not declared. B5 declares no
    arithmetic. So a component reads a special number, and the value
    of a `q` whose whole result is a special number, only by the kind
    tests, comparisons with literals and `String(n)`.
- **B6–B8.** The derivation and the commit argument read the new
  values only through the reads above. The proposed transfer uses equality of the corresponding
  `String(n)` outputs for these text children.
- **B16 and B17.** The nodes of `ΠL` and `ΠN` act only on chunk 0 and
  on iterator sites, and they read `v` only by declared reads. These cases supply the proposed B16 and B17 transfer.

The proposed B8, B16 and B17 extension concerns inputs of `D` and assumes the proposed inclusion of `MRS`. Each input of `MRU` is an input of `MRS` with no special
number, so Part 1 changes no earlier result.

**Part 2: the class `MRSH`.** An input `BH` of `MRSH` (LLP 0156 B19)
has a base input `B` of `MRS`, and `B` has the base input `B0`. Take
the premises of B27 with `MRS` in place of `MRU`:

- the premises of `MRS` for `B`: those of LLP 0159 B22, items 1–4 of
  that section, over the premises of `MRU` that B27 takes;
- the premise of no authored ledger use of LLP 0156 B12, with EH,
  KH1–KH5 and KR as LLP 0156 B19 reads them;
- the family premises of B1 for `B`, with SV read as the service of
  LLP 0159 B8 and B19–B22, and A1–A7 of LLP 0161 B1 read as
  LLP 0161 B15 reads them;
- SIR of B21, and SI of B23 when `B` has a Blob, with SIP for each part
  row of each Blob;
- HD, HN, CD, HL and HE of B11.

The profile, the client and the programs are those of B25. The comparison assumes the proposed inclusion of `B` in `D` from Part 1.

**Actual and erased.** As in B27, with LLP 0156 B19 in place of
LLP 0156 B18. `BH` is not claimed to be in `D`. The server facts of the
run of `BH` come from LLP 0156 B19 only. The erased object is the word
`w0` of a completed run of `BH` and the client run of its re-split, a
virtual run. B28 does not claim that a run of `B` produces `w0`, or
that the two runs have the same IDs, host write results, host read
schedule, Promise fulfillment order or flush cuts.

**The server inventory.** The proposed server transfer uses B27 items 1–7 for `BH`, as read
in LLP 0156 B19, with these readings for the special numbers:

- **Item 1.** The special-number step makes no task, no ping and no
  flush, so every hint call still runs in the root task (LLP 0156 B19
  step 1).
- **Item 3.** The runs of `BH` and `B` push the same rows, with the
  same markers at the same slots of the same holder rows, and one
  model row at `q` in the retry of each `q` whose whole result is a
  special number. The step adds no ID, no pending unit, no row and no
  pair (LLP 0156 B19 step 3).
- **Item 4.** The step adds no row kind. The row at such a `q` is an
  untagged model row with a hex ID and a colon (LLP 0156 B19 step 4).
- **Items 5 and 6.** As in B27. The step adds no empty length row
  (LLP 0156 B19 steps 5 and 6).
- **Item 7.** The certified observation of `B` has the leaf rule of
  LLP 0159 B22, SameValue for each special number (LLP 0156 B19
  step 7).

**The special numbers on the client.** These facts add to facts 1–15
of B25–B27. Each reads only the program state and the bytes of the
row that it completes.

16. **The marker.** The marker is read in the one parse of its holder.
    Case `I`, `-` or `N` returns the number with no chunk lookup, no
    handler, no dependency, no reference and no entry
    (`Source packages/react-client/src/ReactFlightClient.js:3227@f732f2ad70f3`).
    The case reads only the bytes of the marker and the globals of
    LLP 0159 B22 item 4. So the count of fact 6 of B25 does not change:
    the marker adds no dependency at its holder.
17. **The revival.** In the same parse the plain-record branch writes
    the number back to the field
    (`Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`),
    and the array branch writes it back to the index of an array or to
    index 1 of a pair (6515). Both write the fresh value that
    `JSON.parse` made for the row, before the holder is initialized and
    before a reference fills a slot of it, and they call nothing. No
    field is deleted. The proposed comparison would check equal numeric writes and slots
    under paired state and row bytes. The test of the
    element tag at index 0 is false (LLP 0159 B22).
18. **The row at `q` with a special-number result.** Fact 5 of B25
    holds: the fill keeps a recipe, or resolves the chunk in place and
    parses it at once. The parse revives the root at the empty key to
    the number (6507). It makes no handler, so the chunk ends
    `INITIALIZED` with that value and the reason `null` (1232, 2016).
    Its wake passes the number to the entries of React.

**Program state.** The program state of B27, with these parts added:
each special-number slot of a decoded tree and each chunk `q` whose
value is a special number. A special number is compared by SameValue.

**Proposed `ST-F` transfer for `MRSH`.** The proposed transfer of `ST-F` from B25 concerns completed runs of an input `BH` of `MRSH`, with the program state above. The proposed slice comparison also checks special-number writes.

*Explanation.* The argument of `ST-F` in B27, with these additions.

1. **Base.** The marker makes no chunk, so step 1 of B27 is unchanged.
2. **A slice.** A parse of a holder revives each marker by facts 16
   and 17, and the completion of a row at `q` with a special-number
   result is that of fact 18. Each of these reads only the program
   state and the bytes of the row. The proposed check would match completion effects under paired
   prior state. A hint row changes none of this.
3. **Empty length rows.** The step adds none, so step 3 of B27 is
   unchanged.
4. **A job.** A `then` of React on a recipe at a `q` whose row holds a
   marker, or whose whole result is a special number, parses it in
   that job by facts 16–18. The proposed job check compares parse values and grants under
   paired state.
5. **EOF.** A chunk `q` whose value is a special number is
   `INITIALIZED` with the reason `null`, so the sweep does not change
   it
   (`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1553@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:1557@f732f2ad70f3`).
   The marker names no ID, so a parse after EOF looks up no chunk for
   it. Step 5 of B27 treats the rest.

**Each base.** As in B25. The step adds no chunk, so the chunks of the
trees and of `B0` stay disjoint as in B25–B27.

**The client run of the re-split.** The proposed transfer uses B27 with
LLP 0159 B22 and LLP 0161 B15 added to the client lemmas. It would compare these cases for the virtual run:

- LLP 0159 B22 reads the pinned client and the rows. The rows are
  facts of `w0` (server inventory item 3), and the client run of the
  re-split gets `w0` in order.
- LLP 0161 B15 reads A1–A7 for `MRS`. A5 enters only as the delivery of
  every row of `w0`, which item 5 gives.

None of them reads a host write result, a server schedule or a server
state other than the rows. The proposed comparison treats the completing client re-split as a
run of the candidate word of `B`.

**The route through `D` for the run of `BH`.** The proposed transfer uses B27 with these readings:

1. **Root grant.** The marker adds no dependency to the root, so the
   form of the root grant is that of B25 item 1.
2. **Nodes and counts.** As in B25 item 2.
3. **L1.** Server inventory item 7 gives the certified observation of
   `B`, with the leaf rule of LLP 0159 B22. A grant on a `q` whose
   whole result is a special number is eager or late. A holder with
   special-number slots keeps its other dependencies, so its grant can
   still be deferred, as in B25.
4. **L2.** The proposed `RJ` check uses B25 item 4. A grant on a `q` whose value is
   a special number calls the React entries with that number.
5. **L3.** A special-number slot is written by the parse that makes
   its container. The value of a `q` whose whole result is a special
   number is written once, at its initialization (fact 18). The proposed check would require that reads see no placeholder.
6. **Render capture.** As in B25 item 6. A special number is in the
   reads only through the declared reads of Part 1.
7. **EOF.** Step 5 above and B25 item 7.

**Proposed claim.** The B5–B8 transfer to establish concerns `MRSH` with a program of `Π`, `ΠL` or `ΠN`
and `≈` of B5 for the base input, for the container only, under the
premises of Part 2. Take an input `BH` of `MRSH`, a program, code of
`PB` with `T`, and two schedules that complete and satisfy `RS`, with
H1–H3 and `FA` for `ΠN`. The proposed comparison checks equal sampled host observations of
the container.

*Explanation.* `ST-F` for `MRSH`, the client run of the re-split and the
route above supply cases for the proposed root grant, N, O, NN and S,
L1–L3, site and chunk delivery, `RJ` and `EX` checks. The proposed B5 transfer uses `≈`
of `B` as in B25, with the readings of Part 1: each special number
compared by SameValue, each comparison with a literal and each
`String(n)` the same in both runs. LLP 0156 B19 step 7 carries the
observation of `B` to `BH`. The proposed B6–B8 transfer targets equality of sampled host observations, with the hint writes outside the container as in B25.

**What B28 does not claim.** The paragraphs of B27 hold with `BH` in
place of its input. In addition, B28 does not claim that strict
equality or `String(n)` tells a special number from another number,
that a program may compute with a special number, or any result for a
special number as a Map key or a Set member, a BigInt or an array
hole. B29 gives the result for `NaN` and the infinities as Map keys
and Set members, and B31 for BigInt values. It does not claim that
`BH` is in `D`, a replay of the erased run, or any host effect of a
hint.

**Limits.** Each names its first missing obligation.

- **Inputs outside `MRS`.** As in the list beyond B22 of LLP 0159.
  B29 admits `NaN` and the infinities as Map keys and Set members, and
  negative zero is never one (LLP 0159 B23 item 2). B31 admits BigInt
  values with the reads of B5 that it names, and B32 BigInt keys and
  members. An array hole needs an observation rule for holes. The
  other leaves of LLP 0107 and the other cases beyond B21 are as in
  the limits of B27.
- **Arithmetic and other reads.** Arithmetic on a decoded number, and
  the reads of L4 of B10.
- **Other hint sites and the other limits.** As in the limits of B25.

<a id="b29-special-number-keys-and-members-mrk-in-d-and-mrkh-with-hints"></a>

### B29: Special-number keys and members: `MRK` as a candidate for `D`, and `MRKH` with hints

Prose-only. B28 takes `MRS`. This section widens B28 to `NaN`,
`Infinity` and `-Infinity` as Map keys and Set members, the class
`MRK` of LLP 0159 B23. Negative zero is never a key or a member of a
native Map or Set (LLP 0159 B23 item 2). Authored code that passes
negative zero to `set`, `add` or a constructor makes the key or member
`+0`, so that input is an input of `MRF`. Part 1 proposes including the hint-free
inputs of `MRK` over the bases of B1 in `D`, and considers the declared
reads of B5 that reach a key or a member. Part 2 proposes a container comparison for the class
`MRKH` of LLP 0156 B20, through `ST-F` with the keys
and members read. No model result is a premise. No model run checks
`MRK` or `MRKH`.

**Part 1: Proposed inclusion of `MRK` in `D`.** Let `B` be an input of `MRK` whose base input
is one of the bases of B1, with the premises of LLP 0159 B23. The proposed transfer uses these B28 prerequisites for `B`:

1. **Base of LLP 0159.** The proposed LLP 0159 B23 comparison uses B2–B9 for `MRK`, with the
   certified observation of its B7 with the additions of its B12–B14,
   B17 and B19–B23. The target is to preserve the authored size and order, with
   SameValue for each special-number key and member.
2. **Chunk delivery.** LLP 0161 B16 reads LLP 0161 B1–B11 for every
   input of `MRK`. The marker at a key or a member adds no chunk, edge,
   entry or reference, and the construction adds each key and member
   once.
3. **Site delivery.** The step at a key or a member reads only its slot
   and the length of its index key, writes only the task model, the
   row size and a slot of the copy of the row at `L`, and gets no
   dedupe entry (LLP 0159 B23, LLP 0156 B20 step 3). So each iterator
   site of `B` is a site of LLP 0160 B1 items 2–4, as in B1.
4. **Family lemmas.** The base input of `B` is a base input of B1, with
   its own family lemmas.

The proposed transfer would include these inputs in `D`. These are the readings for the keys
and members:

- **B2 and B3.** The marker names no chunk, so it is never an operand
  of `use`. A holder of a collection keeps its list use, so a grant on
  it takes the forms of B25.
- **B4.** The keys and members of a collection are written once, by its
  construction from the list after the list group has no dependency
  (fact 8 of B25). No write site of `WS` writes them later: a fill
  writes only its own slot, and no component writes a value that it
  can reach from its props (B2 item 3).
- **B5.** No new read is declared. The rows of B5 reach a key or a
  member in these ways:
  - **Map entries.** The row of B5 reads `m.size` and the entries of a
    Map in iteration order. If both runs construct a Map from corresponding ordered lists,
    distinct keys under SameValueZero prevent entry collapse (LLP
    0159 B23 item 3). The proposed comparison targets matching
    `m.size`, entry order and SameValue keys.
  - **Set members.** The row of B5 reads `s.size` and the members in
    iteration order. The same argument holds for the members.
  - **A key or a member as a scalar.** A special-number key or member
    is read by the kind tests, comparisons with literals and
    `String(n)`, as B28 reads a special number. The proposed comparison would match those results across runs. The row of B5 uses a key as text only when
    `typeof` gives `string` or `number`, so a special-number key can be
    text by B2 item 7.
  - **No claim on the text of keys.** B29 does not claim that the
    texts of the keys of one Map are distinct. `String(NaN)` is
    `'NaN'`, which can also be a string key of the same Map. No result
    needs that claim: by B2 item 6 the key of each element is a
    traversal index or a literal, never a Map key.
  - **No lookup.** B29 declares no `get`, `has` or `delete` of a Map or
    a Set. So no read of B29 applies the operation of LLP 0159 B23
    item 2 to an argument. B30 adds the rows for `get` and `has` with
    a scalar argument. `delete` stays undeclared.
  - **Construction is not a read.** The operation of LLP 0159 B23 item
    2 acts when code builds a collection. On the server the input then
    holds `+0`. On the client no key or member of the list is negative
    zero, so the operation changes none of them. The renderer reads
    only the decoded collection.
- **B6–B8, B16 and B17.** The derivation, the commit argument and the
  nodes of `ΠL` and `ΠN` read the keys and members only through the
  reads above.

The proposed B8, B16 and B17 extension concerns inputs of `D`, conditional on the proposed inclusion of `MRK`. Each input of `MRS` is an input of `MRK` with no
special-number key or member, so Part 1 changes no earlier result.

**Part 2: the class `MRKH`.** An input `BH` of `MRKH` (LLP 0156 B20)
has a base input `B` of `MRK`. Take the premises of B28 with `MRK` in
place of `MRS`, LLP 0156 B20 in place of LLP 0156 B19, LLP 0161 B16 in
place of LLP 0161 B15, and the premises of LLP 0159 B23 items 1–3 over
those of `MRS`. The profile, the client and the programs are those of
B25. The comparison assumes the proposed inclusion of `B` in `D` from Part 1.

**Actual and erased.** As in B28. `BH` is not claimed to be in `D`.
The erased object is the word `w0` of a completed run of `BH` and the
client run of its re-split, a virtual run.

**The server inventory.** Items 1–7 of B28 hold for `BH` as LLP 0156
B20 states them. The runs of `BH` and `B` push the same rows at `L`,
with the same markers at the same key and member slots. The step adds
no ID, pending unit, row or pair. Item 7 has the observation of
LLP 0159 B23.

**The keys and members on the client.** These facts add to facts 1–18
of B25–B28. Each reads only the program state and the bytes of the row
that it completes.

19. **The marker at a key or a member.** Facts 16 and 17 hold at
    index 0 of a pair and at an index of a Set list. The parse of the
    row at `L` revives the marker by case `I`, `-` or `N`
    (`Source packages/react-client/src/ReactFlightClient.js:3227@f732f2ad70f3`)
    and writes the number back to the index (6531–6532). It adds no
    dependency to the list group.
20. **The construction.** Fact 8 of B25 holds. With the same list,
    `new Map` and `new Set` add each key and member once, in the order
    of the list, because the keys and members are distinct by
    SameValueZero and none is negative zero (LLP 0159 B23). The proposed comparison would check collection size and the
    ordered keys and members.

**Program state.** The program state of B28, with each special-number
key and member of a decoded collection added, compared by SameValue.

**Proposed `ST-F` transfer for `MRKH`.** The proposed transfer of `ST-F` from B25 concerns completed runs of an input `BH` of `MRKH`, with the program state above. The proposed slice comparison also checks key and member writes
and collection constructions.

*Explanation.* The argument of `ST-F` in B28, with facts 19 and 20 at the
parse of each row at `L` and at the release of `L`. The proposed check would match completion effects under paired
prior state. A hint row changes none of this.

**The client run of the re-split and the route through `D`.** As in
B28, with LLP 0159 B23 and LLP 0161 B16 added to the client lemmas.
They read the pinned client and the rows of `w0`, and no host write
result, server schedule or server state other than the rows.

**Proposed claim.** The B5–B8 transfer to establish concerns `MRKH` with a program of `Π`, `ΠL` or `ΠN`
and `≈` of B5 for the base input, for the container only, under the
premises of Part 2. Take an input `BH` of `MRKH`, a program, code of
`PB` with `T`, and two schedules that complete and satisfy `RS`, with
H1–H3 and `FA` for `ΠN`. The proposed comparison checks equal sampled host observations of
the container.

*Explanation.* `ST-F` for `MRKH`, the client run of the re-split and the
route supply cases for the proposed root grant, N, O, NN and S,
L1–L3, site and chunk delivery, `RJ` and `EX` checks. The proposed B5 transfer uses `≈` of
`B` as in B25, with the readings of Part 1. LLP 0156 B20 step 7
carries the observation of `B` to `BH`. The proposed B6–B8 transfer targets equality of sampled host observations, with the hint writes outside the container as in
B25.

**What B29 does not claim.** The paragraphs of B28 hold with `BH` in
place of its input. In addition, B29 does not claim a result for a
lookup by `get`, `has` or `delete` (B30 gives `get` and `has`), that
the texts of the keys of one
Map are distinct, or any fact about the value that authored code
passed to `set`, `add` or a constructor. It does not claim that `BH`
is in `D`, a replay of the erased run, or any host effect of a hint.

**Limits.** Each names its first missing obligation.

- **Inputs outside `MRK`.** As in the list beyond B23 of LLP 0159. B31
  admits BigInt values with the reads of B5 that it names, and B32
  BigInt keys and members. An array hole needs an observation rule for
  holes. A collection whose
  entries a host adds by other steps needs an inventory of those
  steps.
- **Lookup and other reads.** B30 adds `get` and `has` with a scalar
  argument, and its limits name the other lookups. Arithmetic on a
  decoded number and the reads of L4 of B10 stay outside.
- **Other hint sites and the other limits.** As in the limits of B25.

### B30: Native lookups `get` and `has` with scalar arguments

Prose-only. B30–B46 give conditional source and language derivations
under Q67–Q69. Their broader claims remain open for model-checking
evidence. Q66 keeps the optional read syntax frozen.

B5 up to B29 declares no lookup on a Map or a Set. This
section adds three declared reads to B5: `m.get(k)` and `m.has(k)` on
a decoded Map `m`, and `s.has(k)` on a decoded Set `s`, each with an
argument `k` of the forms below. The explanation proposes checking congruence for inputs of `D`
under B1–B4 and gives corresponding obligations for earlier lifts. For the language facts it reads the
ECMAScript specification: the 2025 edition and the current draft,
which state these steps in the same way. No model result is a
premise. No model run checks the lookups.

**The admitted lookups.** A lookup of B30 is a call in code of `PB`
of the form `m.get(k)`, `m.has(k)` or `s.has(k)`, with exactly one
argument, and with these properties:

1. **Receiver.** `m` is a decoded Map and `s` a decoded Set, reached
   from the props or from the result of a `use` position by declared
   reads of B5. On the client `createMap` and `createSet` made each
   with the `Map` or `Set` constructor
   (`Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:2898@f732f2ad70f3`).
   The method is read by the property name `get` or `has` on the
   receiver and called on it. There is no optional call, no `call`,
   `apply` or `bind`, and no method that code stores apart from its
   receiver.
2. **Argument.** `k` is an **admitted argument**, a value of one of
   these forms:
   - a `Literal` of the specification: `null`, `true`, `false`, a
     numeric literal or a string literal. A numeric literal has no
     sign, so `-0` is not a literal. `NaN`, `Infinity` and `undefined`
     are reads of global bindings, which B2 item 3 excludes;
   - a **traversal index**: the index of the current step of a
     traversal of B2 item 6;
   - a **list element**: the current element of a traversal of B2
     item 6 over a literal list, when that element is a `Literal`;
   - a **read scalar**: a value that is `undefined`, `null`, a
     boolean, a number, a BigInt or a string, and that is the result
     of one of these declared reads of B5: `x.k`, `a[i]`, `a.length`,
     `m.size`, `s.size`, the key or the value of a Map entry, a member
     of a Set, `r.done`, `r.value`, `b.size`, `b.type`, `use(c)`, a
     `get` of this section, a Date read of B35 items 2–4, or a
     typed-array read of B36, which adds `t.byteLength` and reads
     `a.length` and `a[i]` on a typed array, or a read of B37, which
     adds `a.byteLength` of an `ArrayBuffer`, `v.byteLength` of a
     `DataView` and the getters of a `DataView`, each also with the
     read scalar operands of B38 and the read scalar byte orders of
     B39, or the `undefined` of an element read of B39 whose key
     misses, or `ks.length` or `ks[i]` of a key list of B41, or
     `x[k]` of B42, or `vs.length` or a scalar `vs[i]` of a value list
     of B43, or `es.length`, `p[0]` or a scalar `p[1]` of an entry list
     of B44, or a scalar result of a read of B46 with an index
     operand. Some of these results, such as `a.length`, `r.done`,
     `b.size` and the results of B35–B39 and B41, are not decoded
     values;
   - a **kind test**: the result of a kind test of B5, which is
     `typeof x`, `x === null`, `Array.isArray(x)`, `x instanceof Map`,
     `Set` or `Blob`, or `x instanceof Date` (B35), on a value that the
     code reads by B5;
   - a **comparison**: the result of the comparison of B5 of a scalar
     of these forms with a literal, by an operator of the row of B5,
     which admits all eight for every scalar, a BigInt included (B31,
     B32 Part 3), or the result of a comparison of two read scalars by
     one of the same eight operators (B34);
   - a **number as text**: `String(n)` of a number `n` that is a read
     scalar, as B2 item 7 admits it, or `String(i)` of a traversal
     index `i`. `String(i)` is an operation of the code that B30
     admits only here, as an argument. It is not the key of B2 item 6,
     which is a rule on the key that an element gets, and it is not
     text of B2 item 7, which takes `String(n)` only of a number from a
     declared read;
   - a **BigInt as text**: `String(x)` of a BigInt `x` that is a read
     scalar, as B2 item 7 admits it (B33);
   - a **concatenation** that B2 item 7 admits as text, an admitted
     BigInt part of B33 included;
   - a **`has` result**: the result of an earlier `has` of this
     section;
   - a **presence result**: the result of `k in x` or
     `Object.hasOwn(x, k)` of B41.

   These forms use only values and operations that B2 and B5 already
   admit, with one addition: `String(i)` of a traversal index, as an
   argument only. B30 lets code pass their scalar results to a lookup,
   and admits no other use of them. It adds no text, key, `use`
   operand or element kind, and no conversion other than `String(i)`.
   An argument is not an object, a symbol, or the result of
   arithmetic, of `String` of a value that is not a number or a read
   BigInt, of a method other than a lookup of this section, or of a
   callback.
3. **Totality.** On the decoded values of the input, the receiver has
   the kind of its form and each read scalar has a scalar kind. The
   other forms give a scalar by their operation: a number, a
   `Literal`, a string or a boolean. The decoded kind is part of `≈`
   (B5), so this holds in both runs or in neither. `T` of B2 item 8 is
   the check that each lookup of the code and each operation of its
   argument have these kinds and do not throw on the fixed input.

**Language facts.** The specification gives these facts:

1. **The steps.** `Map.prototype.get(key)` does
   `RequireInternalSlot(map, [[MapData]])`, sets `key` to
   `CanonicalizeKeyedCollectionKey(key)`, and for each record of
   `[[MapData]]` in order returns its `[[Value]]` when its `[[Key]]`
   is not empty and `SameValue([[Key]], key)` is true. Otherwise it
   returns `undefined`. `Map.prototype.has(key)` has the same steps
   and returns `true` or `false`. `Set.prototype.has(value)` has the
   same steps on the elements of `[[SetData]]` and returns `true` or
   `false`.
2. **Canonicalization.** `CanonicalizeKeyedCollectionKey` returns `+0`
   for negative zero and returns every other value unchanged.
3. **Equality.** `SameValue` is false when the types differ. For two
   numbers it is `Number::sameValue`: `NaN` is SameValue to `NaN`, and
   `+0` and negative zero are not SameValue. For other values it is
   `SameValueNonNumber`: `undefined` and `null` each equal themselves,
   BigInts by `BigInt::equal`, strings by their code units, booleans by
   value, and every other value by identity. So `SameValue` is an
   equivalence relation.
4. **No effects.** These steps call no function of the program, convert
   no value and write nothing. A record of `[[MapData]]` or an element
   of `[[SetData]]` is empty only after `delete` or `clear`.
5. **Writers.** Only these methods change the `[[MapData]]` of an
   existing Map: `set`, `delete`, `clear` and, in the draft,
   `getOrInsert` and `getOrInsertComputed`. Only `add`, `delete` and
   `clear` change the `[[SetData]]` of an existing Set. The constructor
   adds through `set` or `add`. `Map.groupBy` writes only the
   `[[MapData]]` of a new Map. `union`, `intersection`, `difference`
   and `symmetricDifference` write only the `[[SetData]]` of a new Set.
6. **Scalar values.** The Number type has one `NaN` value, and to
   ECMAScript code all `NaN` values are the same. `Number::sameValue`
   is true only for two `NaN`s or for the same number.
   `SameValueNonNumber` is true for two strings only with the same code
   units, and for two BigInts, booleans, `undefined`s or `null`s only
   with the same value. So two SameValue scalars are the same value of
   the language.
7. **The operations.** `String(n)` of a number is `ToString(n)`, which
   is `Number::toString(n, 10)`. It gives `'NaN'` for `NaN` and `'0'`
   for `+0` and negative zero. A traversal index is a nonnegative
   integer, so `String(i)` gives its decimal digits. `ToString` of a
   BigInt is `BigInt::toString(x, 10)`, and `String(x)` of a BigInt is
   `ToString(x)` (B33). Binary `+` is
   `ApplyStringOrNumericBinaryOperator`: it applies `ToPrimitive` to
   both operands, which returns a primitive unchanged, and when either
   result is a string it applies `ToString` to both and returns the
   string-concatenation of the two. A template literal applies
   `ToString` to the value of each substitution, with no
   `ToPrimitive`, and returns the string-concatenation of its parts in
   order. `ToString` returns a string unchanged. Only an untagged
   template literal is text of B2 item 7. A tagged template calls its
   tag function instead. `typeof` gives a
   string by the type of its operand. `===` and `!==` are
   `IsStrictlyEqual` and its negation. `==` and `!=` are
   `IsLooselyEqual` and its negation. On two primitive operands
   `IsLooselyEqual` gives `IsStrictlyEqual` for two values of one
   type, and `true` for `null` and `undefined`. Otherwise it converts a
   boolean by `ToNumber` to `+0` or `1`, a string by `ToNumber` against
   a Number, also after a boolean becomes a Number, and a string by `StringToBigInt` against a BigInt, where
   `undefined` from `StringToBigInt` gives `false`. It compares a
   BigInt and a Number by their mathematical values, and gives `false`
   when the Number is not finite. Every other pair gives `false`. Let
   `l` and `r` be the values of the left and the right operand in
   source order. `l < r` is `IsLessThan(l, r)` and `l > r` is
   `IsLessThan(r, l)`, and both give `false` for `undefined`.
   `l <= r` is `IsLessThan(r, l)` and `l >= r` is `IsLessThan(l, r)`,
   and both give `false` when it returns `true` or `undefined` and
   `true` otherwise. The flag `LeftFirst` only orders the two calls of
   `ToPrimitive`. On two primitive operands
   `IsLessThan` applies `ToPrimitive`, which returns each operand
   unchanged. For two strings it compares code units. For a BigInt and
   a string it applies `StringToBigInt` to the string, returns
   `undefined` when that gives `undefined`, and otherwise compares by
   `BigInt::lessThan`. Otherwise it applies `ToNumeric` to each
   operand. `ToNumeric` returns a BigInt unchanged and applies
   `ToNumber` to every other primitive: `undefined` gives `NaN`, `null`
   and `false` give `+0`, `true` gives `1`, a Number stays, and a
   string is parsed by `StringToNumber`. Two Numbers then compare by
   `Number::lessThan` and two BigInts by `BigInt::lessThan`. A BigInt
   and a Number give `undefined` when one is `NaN`, are ordered against
   an infinity by its sign, and otherwise compare by their mathematical
   values. `ToNumber` throws only for a symbol or a BigInt, and these
   steps apply it to neither. `StringToBigInt` returns a BigInt or
   `undefined` and does not throw. So on two primitive operands that
   are not symbols none of these steps throws, calls a function of the
   program or writes a value, and each result is a function of the two
   values and of the choices of `RoundMVResult` and `Number::toString`,
   which B40 fixes or `NC` makes the same. `StringToBigInt` makes a
   BigInt from a string. The
   allocation premise of LLP 0126 B3 covers that value, as LLP 0159 B24
   item 5 reads it for the BigInts of the input.

**Intrinsics.** The lookups read IN of LLP 0160 B1 and A3 of LLP 0161
B1 as they are stated. A lookup reads no global binding. The argument
forms `String(i)` and `String(n)` read the global `String`, the kind
test `Array.isArray(x)` reads the global `Array`, and the kind test
`x instanceof Date` of B35 reads the global `Date`. B30 reads SG of
B2 item 3 for them, and IN for the function `Array.isArray`. SG is a
premise of B2, not one that B30 adds. A3 keeps the global `Map`
and `Set` of the client unmodified. So `new Map` and `new Set` make an
ordinary object whose prototype is `Map.prototype` or `Set.prototype`
of the client realm, with no own property. No write site of `WS`
defines a property on a collection, the program writes no decoded
value (B1 item 3), and no component writes a value that it can reach
(B2 item 3). So `m.get`, `m.has` and `s.has` read the properties of
those prototypes. They are intrinsics of the realm, which IN keeps
unmodified, so each is the built-in function of fact 1. Consequence 1
of B3 stays the only widening of A3, IN and P3.

**Fixed collections.** The proposed check requires `[[MapData]]`
and `[[SetData]]` to stay fixed from construction until the sample. The construction is part of the
client step that makes the collection, after its list has no
dependency (fact 8 of B25, the reading of B4 in B29, LLP 0117 B2 for
the collections of the base). By fact 5, a later change needs a call
of a writer on the collection. No write site of `WS` makes one, the
program makes none (B1 item 3), no component makes one (B2 item 3),
and the lookups and the forms of item 2 write nothing (facts 4 and
7). So no record or element is empty. The records of `[[MapData]]`
are the entries of the iteration row of B5, in the same order, and
the elements of `[[SetData]]` are the members. The proposed B4 transfer would check equal lookup results across
renders in one run.

**Claim.** Take two completed schedules of one input of `D` under `Π`,
with `NC` of B40 for each conversion that the language does not fix.
The proposed SameValue closure requires two corresponding evaluations of an admitted argument to yield SameValue values `k1` and `k2`. The proposed lookup correspondence for B30, with corresponding receivers, requires: the same boolean for `has`, and for `get` either `undefined`
in both runs or the values of corresponding entries.

*Proposed induction.* The argument uses well-founded induction on the evaluation of B6. The
evaluation is finite (B6). An operand of a form, and the receiver and
the argument of a lookup, are evaluated before the form or the lookup
that takes them, so this order has no infinite descending chain. Take
a form or a lookup, and take the claim for each value that is
evaluated before it. Assume the proposed conditions for earlier lookups. The induction
would require corresponding branches and traversal steps, so the
argument or lookup can be compared at the same code position.

**The arguments.** Each form of item 2:

- A literal gives the same value in both runs: a numeric literal by
  F1 of B40 or under `NC`, and every other literal by its text.
- A traversal index is the same number, because the traversal is at
  the same step.
- A list element is the same `Literal`, because the list is fixed code
  and the step is the same.
- A read scalar is the result of a declared read. The proposed correspondence uses the B5 cases for declared reads and the induction cases for a `get`.
  Corresponding scalars are SameValue (the scalar row of B5).
- A kind test gives the same string or boolean, because the decoded
  kind is part of `≈` and A3 keeps `Symbol.hasInstance` and the
  prototypes unmodified (B5).
- A comparison, a number or a BigInt as text and a concatenation take
  operands of these forms. A comparison of B34 takes two read scalars. By the induction the operands are SameValue
  scalars, so by fact 6 they are the same values. Each operation is a
  function of those values (B5, fact 7, B33), so the results are the
  same value.
- A `has` result is the same boolean by the induction.

This explains the proposed SameValue closure for `k1` and `k2`. By fact 2 the canonicalized arguments
`c1` and `c2` are SameValue: when `k1` is negative zero, `k2` is also
negative zero, and both become `+0`.

**The keys and members.** The row of B5 for a Map gives the same size
and corresponding keys in the same order (LLP 0159 B13, B19, B23 and
B25, LLP 0117 for the base). A scalar key is SameValue to its
corresponding key: LLP 0117 compares scalar keys by SameValueZero in
a domain with no negative zero, LLP 0159 B21 adds `undefined`, B23
the special numbers and B25 the BigInts by SameValue, and no Map holds
negative zero (LLP 0159 B23 item 2). A key that is an object
corresponds to an object, because the kind is part of `≈`. The row of
B5 for a Set gives the same for its members, which are scalars or
nodes.

**The comparison.** Take index `i` of the two collections: the records
of `[[MapData]]` with the keys `e1` and `e2`, or the elements `e1` and
`e2` of `[[SetData]]`. If both are scalars, they are SameValue, so by
fact 3 `SameValue(e1, c1)` and `SameValue(e2, c2)` are equal. If both
are objects, both tests are false, because `c1` and `c2` are scalars.
No record or element is empty (fixed collections). The proposed check compares the first matching index across runs,
including no match.

**The results.** Under the proposed argument, matching entry tests would give the same `has` boolean in both runs. A miss would give `undefined` for both `get` calls, and a hit would give the `[[Value]]` of the corresponding entry. It is the value that
the iteration row of B5 gives for that entry, at the same authored
position: the Map, the index of the entry and its value. This is the result correspondence the proposed lookup argument needs from that row.

**Readings.** These are the facts that follow, and the facts that B30
does not claim:

- **Negative zero.** A negative zero argument comes only from a read
  scalar, such as a field of `MRS`. No literal, traversal index or
  list element is negative zero, `String(n)` gives `'0'` for it
  (fact 7), and the other forms give strings or booleans. Fact 2 makes
  it `+0` before the comparison. So it finds the key `+0` when the Map
  has one. B30 claims only that both runs give the same result.
- **`NaN`.** `NaN` is SameValue to `NaN`, so a `NaN` argument finds a
  `NaN` key or member of `MRK`, of which a collection has at most one
  (LLP 0159 B23 item 3). `String(n)` of `NaN` is the string `'NaN'`,
  which finds only a string key or member.
- **Missing key and `undefined` value.** `get` gives `undefined` for a
  missing key and for a key whose value is `undefined` (LLP 0159 B21).
  B30 does not claim that `get` tells these apart. `has` gives `false`
  for the first and `true` for the second, in both runs.
- **BigInt.** In `MRI` no key or member is a BigInt (LLP 0159 B24
  item 2). So there a BigInt argument, a read scalar of B31 or a
  literal such as `5n`, matches no key or member in either run (B31).
  In `MRG` a BigInt argument finds the BigInt key or member with the
  same mathematical value, if the collection has one, and no key or
  member of another type, in both runs (B32). The text of a BigInt
  (B33) is a string, so it finds only a string key or member.
- **The result of `get`.** A result that is not `undefined` is a
  decoded value at the position of an entry value. So each row of B5
  applies to it as to that entry value. It can be the receiver of a
  later lookup when it is a Map or a Set, a read scalar argument when
  it is a scalar, text by B2 item 7, or the operand of `use` when it
  is an admitted chunk, because B2 item 5 admits an operand reached by
  declared reads. A result of `undefined` is a scalar, the same in both
  runs. `T` excludes each read on it that throws.
- **The result of `has`.** It is a boolean, the same in both runs. It
  can be the argument of a later lookup (item 2), and a comparison of
  it with a literal and a branch on it are those of B5 and B6. It is
  never text, because B2 item 7 takes no boolean.
- **The operations.** Each kind test, comparison with a literal,
  `String(n)` of a read number, `String(x)` of a read BigInt and
  concatenation of item 2 is one that B5 and B2 item 7 already admit,
  with the operators of the comparison rows of B5, the row of B34
  included. The `String` calls read the global `String` under SG. The one operation that item 2 adds is `String(i)` of a
  traversal index, as an argument only. It is a function of the index
  (fact 7), which is the same in both runs. Arithmetic, other
  conversions, the methods of strings and numbers and callbacks stay
  outside.
- **B2.** B30 adds no element kind to item 1 and no operand class to
  item 5. A `get` result reaches a `use` operand only as a declared
  read, which item 5 already admits. Item 6 does not change: the key
  of each element is still an index or a literal, never a lookup
  result. Item 7 does not change its forms. Only `get` can give a
  string or a number, so a string from a declared read includes a
  string that a `get` gives, and `String(n)` a number that a `get`
  gives. `has` gives a boolean.
- **B3, `RJ` and `EX`.** A lookup and each form of item 2 are steps
  of a render. They run no code of the program, make no registration,
  and read and write no chunk field (facts 4 and 7). So B3, `RJ` and
  `EX` do not change.
- **B4.** Fixed collections above.
- **B6–B8, B16 and B17.** The derivation of B6 has three more rules,
  the lookups, whose congruence is the proposed obligation above. The forms of item 2 are
  leaves and rules that B6 already has: the literals, the traversals,
  the declared reads, the branch tests of B5 and the operations of B2
  items 6 and 7. The commit argument and the nodes of `ΠL` and `ΠN`
  read decoded values only through the declared reads. The proposed B8, B16 and B17 transfer includes inputs of `D` using the B30 lookups. Code with
  no lookup is code of B29, so B30 changes no earlier result.

**Carries.** Each identifies the scope of a proposed transfer:

- **Inputs of `D`.** B8, B16 and B17, for `Π`, `ΠL` and `ΠN`. The
  standalone roots `SB` of B14 and `SX` of B15 are in `D` and are
  included in the proposed B30 transfer.
- **The direct carries.** The inputs `SR`, `SRH`, `SU`, `SUH`, `SW`
  and `SWH` of B11–B13 and B18, `SJ` of B19 and `SJH` of B20 have no
  decoded Map or Set: their outcomes are scalars or trees in the
  record, dense array and binary leaf domain of LLP 0107 (LLP 0126 B1,
  the records and scalars of LLP 0145 B1, LLP 0147–0154 B1, and
  LLP 0156 B1). So no lookup of B30 has a receiver there, and B30 adds
  no case to them, whatever the argument.
- **The virtual carries.** B21–B29 propose B5 for the container with
  `≈` of the base input `B` through the slice transfers and the client
  run of the re-split, together with L1–L3 for the actual run. The actual
  run makes each collection with the pinned client, and IN, A3 and
  `WS` hold. No string of a hint model begins with `$` (KH3 of
  LLP 0156 B13, which B21–B29 read), so the parse of a hint row makes
  no reference, and its model holds no decoded collection of the tree.
  So the hint path calls no writer on such a collection, and the fixed
  collections hold in the actual run. The forms of item 2 read only
  the literals, the traversals of B6, the rows of B5 and the
  operations of B2 items 6 and 7, which B21–B29 propose for the container
  with `≈` of `B`. This explains the proposed extension of SameValue closure to that case. The proposed extension concerns `MH`, `MXH`, `MBH`, the classes of B24,
  `MRFH`, `MRLH`, `MRUH`, `MRSH` and `MRKH`, for the container only,
  under the premises of B21–B29. B30 does not claim that these inputs
  are in `D`, a replay of the erased run, or any host effect of a
  hint.

**What B30 does not claim.** No result for `delete`, `set`, `add`,
`clear`, `getOrInsert`, `getOrInsertComputed`, `forEach`, `keys`,
`values`, `entries`, the set methods or any other method of a Map or a
Set. No result for a lookup with an object argument, an argument that
is not of the forms of item 2, or a receiver that is not a decoded Map
or Set. No result for a lookup on a collection whose prototype or
methods code changed, on a Proxy, or on an instance of a subclass, and
no host effect. No claim that `get` tells a missing key from an
`undefined` value, that strict equality agrees with the lookup, that
`String(n)` keeps negative zero, or that the texts of the keys of one
Map are distinct. B30 adds no grammar of B2 and no ruling.

**Limits.** Each names its first missing obligation.

- **Mutation.** `delete`, `set`, `add`, `clear` and the draft methods
  change the collection, and B2 item 3 excludes them. A renderer that
  calls them needs a write-site inventory for the collection in place
  of B4.
- **Object arguments.** A lookup with a decoded object as argument is
  an identity test between decoded objects, which B5 does not declare.
  It needs the alias partition as a declared read.
- **Other arguments.** An argument from arithmetic, from `String` of a
  value that is not a number or a read BigInt, from another conversion, from a method
  of a string or a number, or from a callback needs a row of B5 for
  that operation.
- **Changed intrinsics and Proxies.** A receiver whose methods or
  prototype are changed needs a premise other than IN and A3.
- **The other limits.** As in the limits of B29.

<a id="b31-bigint-values-mri-in-d-and-mrih-with-hints"></a>

### B31: BigInt values: `MRI` as a candidate for `D`, and `MRIH` with hints

Prose-only. B29 takes `MRK`, and B30 adds the lookups. This section
widens B29 and B30 to the BigInt values of `MRI` of LLP 0159 B24: a
BigInt at the value positions of the trees, which are the fields of
`R`, the values at record keys, array indices, Map values and whole
Promise results. A BigInt is never a Map key or a Set member. Part 1
describes the proposed membership of the hint-free `MRI` inputs
over the B1 bases in `D` and the B5 and B30 read conditions.
Part 2 describes the proposed container transfer for `MRIH` of LLP 0156 B21,
through `ST-F` with the BigInt values read. This section declares no
new read: it names the rows of B5 that apply to a BigInt and the
operators of the comparison row for it. No model result is a premise.
No model run checks `MRI` or `MRIH`.

**Part 1: `MRI` in `D`.** Let `B` be an input of `MRI` whose base input
is one of the bases of B1, with the premises of LLP 0159 B24. The proposed transfer needs the following prerequisites for `B`,
as in the B29 explanation for `MRK`:

1. **Base of LLP 0159.** The proposed comparison needs the open B2–B9
   transfer of LLP 0159 B24, with its B7 observation and the additions
   of B12–B14, B17 and B19–B24. BigInt SameValue compares mathematical
   values. The target is equality of the completed decodes of one
   input without an extra projection.
2. **Chunk delivery.** LLP 0161 B17 reads LLP 0161 B1–B11 for every
   input of `MRI`. The marker adds no chunk, edge, entry or reference,
   no field is deleted, and a chunk `q` whose whole result is a BigInt
   is in the domain with that value.
3. **Site delivery.** The BigInt step reads only its slot, the length
   of its key and the taint registry, writes only the task model, the
   row size and a slot of the server copy, and gets no dedupe entry
   (LLP 0159 B24, LLP 0156 B21 step 3). So no new work reads or writes
   a controller or a value of a handle, and each iterator site of `B`
   is a site of LLP 0160 B1 items 2–4, with LLP 0160 B11 for `MX1`, as
   in B1.
4. **Family lemmas.** The base input of `B` is a base input of B1, with
   its own family lemmas.

The proposed membership in `D` uses these read cases for the
BigInt values:

- **B2 and B3.** The marker names no chunk, so it is never an operand
  of `use`, and React registers on no chunk for it. A `q` whose whole
  result is a BigInt is named by one `$@`, so it is an admitted chunk,
  and `use` returns its value after `'fulfilled'` (B3 item 1). Its
  parse makes no handler and ends `INITIALIZED`, so each grant on it
  is eager or late (LLP 0161 B17). A holder with BigInt slots keeps its
  Blob and list uses, so a grant on it takes the forms of B25 and can
  be deferred. `RJ` does not change: the row at a `q` whose whole
  result is a BigInt is a model row at `q`, and its fill and dispatch
  are those of fact 5 of B25. `EX` reads the parse forms of LLP 0159
  B6 and B15 for each holder, with each BigInt present at the parse.
- **B4.** A BigInt field, array index or Map value is written by the
  parse that makes its container, the first write site of `WS`. No
  later write site writes it: a fill writes only its own slot. The
  value of a `q` whose whole result is a BigInt is written once, when
  the chunk is initialized.
- **B5.** The proposed comparison needs corresponding case-`n` decodes to
  produce SameValue BigInts (LLP 0159 B24). By fact 6 of B30 two SameValue BigInts are
  the same value of the language. The rows of B5 read a BigInt in
  these ways:
  - **Kind tests.** `typeof` gives `'bigint'`, and `x === null`,
    `Array.isArray(x)` and `instanceof` give `false`, in both runs. A3
    keeps `Symbol.hasInstance` and the prototypes unmodified.
  - **A comparison with a literal.** B31 reads a BigInt scalar only
    by `===` and `!==` with a literal. `IsStrictlyEqual` is false when
    the literal is not a BigInt, and is `BigInt::equal` when it is a
    BigInt literal such as `5n`. So the result is a function of the
    two values, the same in both runs. The limit to these two
    operators is a choice of scope of B31, not a missing fact. The row
    of B5 already admits a scalar that is not a BigInt with a BigInt
    literal by all eight operators, and on a BigInt scalar `==`, `!=`,
    `<`, `<=`, `>` and `>=` take the same value-only steps of B30 fact
    7. B32 Part 3 admits these six operators for a BigInt scalar.
  - **No text.** B31 declares no text of a BigInt. B33 admits its
    decimal text by `String(x)`, a substitution of an untagged template
    and `+` with a text operand. `x.toString()` and `toLocaleString`
    stay undeclared. A BigInt is never a child: B2 item 2 admits only
    one string or a list of elements.
  - **Records.** A BigInt field is a field whose value is a BigInt.
    Its key is a string, as for every field of a record. The field is
    an own field in both runs, because the revival writes the value
    back and deletes nothing (LLP 0159 B24, 6548). The proposed comparison needs SameValue results from `x.k` at
    that field. The own-field premise excludes `Object.prototype`
    lookup. A BigInt is never a key of
    a record, and in `MRI` never a key of a Map (LLP 0159 B24 item 2).
  - **Arrays and Maps.** A BigInt index is an own element, so the array
    stays dense in the proposed comparison, which requires
    `a.length` and `a[i]` to give the authored length and SameValue
    BigInts. A Map value is read in the
    iteration order of the entries. No Map key and no Set member is a
    BigInt in `MRI` (LLP 0159 B24 item 2), so the text rule for Map
    keys and the reads of Set members see only the keys and members of
    B29. B32 reads BigInt keys and members.
  - **`use`.** A BigInt is not a chunk, so it is never a `use` operand
    (B2 item 5). `use(c)` on a `q` whose whole result is a BigInt
    returns that BigInt, a scalar that the rows above read.
  - **No other read.** The row `x.k` of B5 is a read on a record, so a
    property read on a BigInt is not declared. B5 declares no
    arithmetic, no unary minus and no conversion to a Number. So a
    component reads a BigInt, and the value of a `q` whose whole result
    is a BigInt, only by the kind tests, by `===` and `!==` with a
    literal, and as the argument of a lookup of B30. B32 Part 3 adds
    the other six comparison operators with a literal, and B33 the
    text forms.
- **B30.** A BigInt can reach a lookup of B30 in two ways: as a read
  scalar of item 2, or as a `Literal` such as `5n`. A comparison of a
  BigInt with a literal gives a boolean, which is a comparison of
  item 2. The proposed extension of B30’s SameValue closure rests on the correspondence that
  each read scalar that is a BigInt is SameValue in the two runs (B5
  above). These are the matches with this domain:
  - **A BigInt argument.** In `MRI` no key of a decoded Map and no
    member of a decoded Set is a BigInt (LLP 0159 B24 item 2), and
    `SameValue` is false for two values of different types (B30 fact
    3). So a BigInt argument matches no key and no member in either
    run: `has` gives `false` and `get` gives `undefined` in both runs.
    `CanonicalizeKeyedCollectionKey` keeps a BigInt unchanged (B30
    fact 2). B32 reads the matches for the BigInt keys and members of
    `MRG`.
  - **A scalar argument that is not a BigInt.** The keys and members
    are those of B29, and the comparison of B30 is the same as in B29.
    A BigInt value of an entry does not change a match, because `get`
    and `has` compare keys, not values.
  - **A `get` result.** When the matched entry of a Map holds a BigInt
    value, `get` gives that BigInt in both runs, SameValue by the row
    of B5 for Map values. It is a read scalar, which the rows above
    read: a kind test, `===` or `!==` with a literal, or the argument
    of a later lookup.

  The readings of B30 for negative zero, `NaN`, a missing key and the
  result of `has` do not change.
- **B6–B8.** The derivation and the commit argument read the BigInts
  only through the reads above. With these reads a BigInt adds no
  text, so the text of each host constructor is the same as for the
  same input with each BigInt read only by these reads. B33 reads the
  text forms.
- **B16 and B17.** The nodes of `ΠL` and `ΠN` act only on chunk 0 and
  on iterator sites, and they read `v` only by declared reads. The proposed B16 and B17 transfer uses that read restriction.

The proposed extension of B8, B16, B17 and B30 concerns inputs of `D` and assumes the proposed inclusion of `MRI`. Each input of `MRK` is an input of
`MRI` with no BigInt, so Part 1 changes no earlier result.

**Part 2: the class `MRIH`.** An input `BH` of `MRIH` (LLP 0156 B21)
has a base input `B` of `MRI`. Take the premises of B29 with `MRI` in
place of `MRK`, LLP 0156 B21 in place of LLP 0156 B20, LLP 0161 B17 in
place of LLP 0161 B16, and the premises of LLP 0159 B24 items 1–5 over
those of `MRK`. The profile, the client and the programs are those of
B25. The proposed route uses the membership obligation of Part 1.

**Actual and erased.** As in B28. `BH` is not claimed to be in `D`.
The erased object is the word `w0` of a completed run of `BH` and the
client run of its re-split, a virtual run.

**The server inventory.** The proposed `BH` transfer uses B28 items 1–7 as read in LLP 0156 B21. The BigInt step makes no task, ping or flush, so every
hint call still runs in the root task. The proposed comparison needs corresponding rows for `BH` and `B`,
with matching markers at corresponding slots of the holder rows, and one model row at `q` in the retry of each `q` whose
whole result is a BigInt. The step adds no ID, pending unit, row, pair,
row kind or empty length row. Item 7 has the observation of LLP 0159
B24.

**The BigInt values on the client.** These facts add to facts 1–20 of
B25–B29. Each reads only the program state and the bytes of the row
that it completes.

21. **The marker.** The marker is read in the one parse of its holder.
    Case `n` returns `BigInt` of the decimal text, with no chunk
    lookup, no handler, no dependency, no reference and no entry
    (`Source packages/react-client/src/ReactFlightClient.js:3252@f732f2ad70f3`).
    It reads only the bytes of the marker and the global `BigInt` of
    LLP 0159 B24 item 4. So the count of fact 6 of B25 does not
    change.
22. **The revival.** The proposed transfer uses the fact 17 case with the BigInt in
    place of the number: the plain-record branch writes it back to the field
    (`Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`),
    and the array branch writes it to the index of an array or to
    index 1 of a pair (6515), in the same parse, with no deletion. With matching program state and row bytes, the proposed step comparison
    would pair writes of SameValue BigInts to the same slots.
23. **The row at `q` with a BigInt result.** The proposed transfer uses the fact 18 case with the BigInt
    in place of the number. The chunk ends `INITIALIZED` with the
    BigInt and the reason `null` (1232, 2016), and its wake passes the
    BigInt to the entries of React.

**Program state.** The program state of B29, with these parts added:
each BigInt slot of a decoded tree and each chunk `q` whose value is a
BigInt, compared by SameValue.

**Proposed `ST-F` transfer for `MRIH`.** The proposed transfer of `ST-F` from B25 concerns completed runs of an input `BH` of `MRIH`, with the program state above. The slice obligation also compares the BigInt writes.

*Prose derivation.* The argument of `ST-F` in B29, with facts 21–23 in
place of
facts 16–18 at each BigInt slot and each `q` whose whole result is a
BigInt. The proposed step comparison starts each completion in matching
program states and would compare its effects in both runs. A hint row changes none
of this. At EOF a chunk `q` whose value is a BigInt is `INITIALIZED`
with the reason `null`, so the sweep does not change it
(`Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1553@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:1557@f732f2ad70f3`),
and the marker names no ID.

**The client run of the re-split and the route through `D`.** As in
B28, with LLP 0159 B24 and LLP 0161 B17 added to the client lemmas.
They read the pinned client and the rows of `w0`, and no host write
result, server schedule or server state other than the rows. The
marker adds no dependency to the root, a grant on a `q` whose whole
result is a BigInt is eager or late, and the proposed L3 transfer uses the write to each BigInt slot in the
parse that makes its container.

**The lookups.** The proposed virtual B30 transfer for `MRIH` uses the following frame: no string
of a hint model begins with `$` (KH3 of LLP 0156 B13), so the hint path
calls no writer on a decoded collection, and the readings of Part 1
for B30 describe the open comparison of the container with `≈` of `B`.

**Proposed claim.** The B5–B8 transfer to establish concerns `MRIH` with a program of `Π`, `ΠL` or `ΠN`
and `≈` of B5 for the base input, for the container only, under the
premises of Part 2, with code of `PB` that can make the lookups of B30.
Take an input `BH` of `MRIH`, a program, code of `PB` with `T`, and two
schedules that complete and satisfy `RS`, with H1–H3 and `FA` for
`ΠN`. The proposed comparison requires equality of the two sampled host observations of the container.

*Prose derivation.* `ST-F` for `MRIH`, the client run of the re-split
and the
route are premises for the proposed root grant, Lemmas N, O, NN and
S, L1–L3, site and chunk delivery, `RJ` and `EX`. The proposed B5 and
B30 comparison uses `≈` of `B` as in B25 and the readings of Part 1. The comparison also needs the proposed observation transfer from `B`
to `BH` in LLP 0156 B21 step 7. The proposed B6–B8 transfer targets equality of sampled host observations, with the hint writes outside the container as in
B25.

**What B31 does not claim.** The paragraphs of B29 hold with `BH` in
place of its input. In addition, B31 does not claim a result for a
program that converts a BigInt to text or to a Number, computes with
it, reads a property of it or renders it as a child. B32 gives the
comparisons by `==`, `!=`, `<`, `<=`, `>` and `>=` with a literal, and
a BigInt as a Map key or a Set member, and B33 the text forms. B31
adds no `use` operand class, no element kind, no text form and no
ruling. It does not claim
that `BH` is in `D`, a replay of the erased run, or any host effect of
a hint.

**Limits.** Each names its first missing obligation.

- **Inputs outside `MRI`.** As in the list beyond B24 of LLP 0159.
  B32 admits BigInt Map keys and Set members (LLP 0159 B25). An array
  hole needs an observation rule for holes.
- **Other reads of a BigInt.** Conversion, arithmetic and property
  reads need a row of B5 for that operation. B32 Part 3 admits the
  loose and relational comparisons with a literal, and B33 the text
  forms.
- **Lookups and the other limits.** As in the limits of B29 and B30.

<a id="b32-bigint-keys-and-members-mrg-in-d-mrgh-with-hints-and-bigint-comparisons"></a>

### B32: BigInt keys and members: `MRG` as a candidate for `D`, `MRGH` with hints, and BigInt comparisons

Prose-only. B31 takes `MRI`. This section widens B31 to BigInt Map
keys and Set members, the class `MRG` of LLP 0159 B25. Part 1 describes the proposed membership of the hint-free `MRG`
inputs over the B1 bases in `D` and the B5 and B30 read conditions
for BigInt keys and members. Part 2 describes the proposed container
transfer for `MRGH` of LLP 0156 B22, through `ST-F` with the keys and members read. Part 3
widens the comparison row of B5: a BigInt scalar can also be compared
with a literal by `==`, `!=`, `<`, `<=`, `>` and `>=`. For the language
facts it reads the ECMAScript specification: the 2025 edition and the
current draft, which state these steps in the same way. No model
result is a premise. No model run checks `MRG` or `MRGH`.

**Part 1: `MRG` in `D`.** Let `B` be an input of `MRG` whose base input
is one of the bases of B1, with the premises of LLP 0159 B25. The proposed transfer needs the following prerequisites for `B`,
as in the B31 explanation for `MRI`:

1. **Base of LLP 0159.** The proposed comparison needs the open B2–B9
   transfer of LLP 0159 B25 with its B7 observation and the additions
   of B12–B14, B17 and B19–B25. It requires the authored collection
   keys and members in the same order and size, with SameValue
   BigInt keys and members.
2. **Chunk delivery.** LLP 0161 B18 reads LLP 0161 B1–B11 for every
   input of `MRG`. The marker at a key or a member adds no chunk, edge,
   entry or reference, and the construction adds each key and member
   once.
3. **Site delivery.** The step at a key or a member reads only its
   slot, the length of its index key and the taint registry, writes
   only the task model, the row size and a slot of the copy of the row
   at `L`, and gets no dedupe entry (LLP 0159 B25, LLP 0156 B22 step
   3). So each iterator site of `B` is a site of LLP 0160 B1 items 2–4,
   with LLP 0160 B11 for `MX1`, as in B1.
4. **Family lemmas.** The base input of `B` is a base input of B1, with
   its own family lemmas.

The proposed membership in `D` uses these read cases for the
BigInt keys and members:

- **B2 and B3.** The marker names no chunk, so it is never an operand
  of `use`. A holder of a collection keeps its list use, so a grant on
  it takes the forms of B25.
- **B4.** The keys and members of a collection are written once, by its
  construction from the list after the list group has no dependency
  (fact 8 of B25). No write site of `WS` writes them later: a fill
  writes only its own slot, and no component writes a value that it
  can reach from its props (B2 item 3).
- **B5.** Part 1 declares no new read. The rows of B5 reach a BigInt
  key or member in these ways:
  - **Map entries.** The row of B5 reads `m.size` and the entries of a
    Map in iteration order. The proposed Map comparison needs one construction per run from
    corresponding lists. Its keys are distinct by SameValue, and a BigInt key
    differs from each key of another type (LLP 0159 B25 item 3), so no
    entry collapses. The target comparison matches `m.size` and entry order with
    SameValue BigInt keys.
  - **Set members.** The row of B5 reads `s.size` and the members in
    iteration order. The proposed member comparison uses the same conditions.
  - **A key or a member as a scalar.** A BigInt key or member is a
    scalar that the rows of B31 read: the kind tests, a comparison with
    a literal by an operator of the comparison row (Part 3), and the
    argument of a lookup of B30. By fact 6 of B30 two SameValue
    BigInts are the same value of the language, so each read gives the
    same result in both runs.
  - **No text and no conversion.** As B32 stated them, the row of B5
    used a Map key as text only when `typeof` gives `string` or
    `number`, and `typeof` of a BigInt is `'bigint'`. B2 item 7 took
    `String(n)` only of a number, and a Set member was text only as a
    string from a declared read. So B32 shows a BigInt key or member
    as no text, and no read converts it to a Number. B33 adds `bigint`
    to that row and admits the decimal text of a BigInt key or member
    by its forms.
  - **No key of an element.** By B2 item 6 the key of each element is
    a traversal index as a string or a literal. So a BigInt key or
    member is never the key of an element. A traversal over the
    entries of a Map or the members of a Set gives its elements the
    index keys `'0'`, `'1'` and so on, whatever the keys of the Map.
  - **No child.** B2 item 2 admits only one string or a list of
    elements as children. So a BigInt key or member is never a child.
- **B30.** These are the readings of the lookups of B30 for the inputs
  of `MRG`:
  - **The arguments.** A BigInt argument is a `Literal` such as `5n`
    or a read scalar: a BigInt value of `MRI`, a BigInt key of a Map
    entry or a BigInt member of a Set from the iteration rows, or the
    result of a `get`. The proposed extension of B30’s SameValue closure rests on the correspondence that each such read scalar is SameValue in the two runs
    (Part 1 above, B31). A comparison of item 2 takes the operators of
    Part 3, and gives the same boolean in both runs.
  - **Canonicalization.** `CanonicalizeKeyedCollectionKey` keeps a
    BigInt unchanged (B30 fact 2). So the canonicalized arguments are
    SameValue when the arguments are.
  - **The keys and members.** The argument in B30 needs that each scalar
    key is SameValue to its corresponding key. LLP 0159 B25 gives this
    for the BigInt keys and members, and the other keys and members are
    those of B29. Corresponding keys have the same type, because the
    decoded kind is part of `≈`.
  - **The comparison.** For a BigInt key `e` and a BigInt argument `c`,
    `SameValue(e, c)` is `BigInt::equal`. For `e` and `c` of different
    types it is false (B30 fact 3). With `e1` SameValue to `e2` and
    `c1` SameValue to `c2`, `SameValue(e1, c1)` and `SameValue(e2, c2)`
    are equal, because SameValue is an equivalence relation. So the
    proposed B30 transfer uses matching first true indices or no
    match in either run.
  - **The matches.** A BigInt argument finds the BigInt key or member
    with the same mathematical value, if the collection has one, and
    no key or member of another type. So `m.get(1n)` does not find a
    key `1` or `'1'`, and `m.get(1)` does not find a key `1n`. A
    collection has at most one match (LLP 0159 B25 item 3). B32 claims
    only that both runs give the same result.
  - **A `get` result.** When the matched entry holds a value, `get`
    gives the value of that entry in both runs, at the same authored
    position, and the rows of B5 read it as that entry value.

  The readings of B30 for negative zero, `NaN`, a missing key and the
  result of `has` do not change. The reading of B30 that a BigInt
  argument matches no key or member holds for the inputs of `MRI`
  (B31), and this reading replaces it for the inputs of `MRG`.
- **B6–B8, B16 and B17.** The derivation, the commit argument and the
  nodes of `ΠL` and `ΠN` read the keys and members only through the
  reads above.

The proposed extension of B8, B16, B17 and B30 concerns inputs of `D` and assumes the proposed inclusion of `MRG`. Each input of `MRI` is an input of
`MRG` with no BigInt key or member, so Part 1 changes no earlier
result.

**Part 2: the class `MRGH`.** An input `BH` of `MRGH` (LLP 0156 B22)
has a base input `B` of `MRG`. Take the premises of B31 with `MRG` in
place of `MRI`, LLP 0156 B22 in place of LLP 0156 B21, LLP 0161 B18 in
place of LLP 0161 B17, and the premises of LLP 0159 B25 items 1–3 over
those of `MRI`. The profile, the client and the programs are those of
B25. The proposed route uses the membership obligation of Part 1.

**Actual and erased.** As in B28. `BH` is not claimed to be in `D`.
The erased object is the word `w0` of a completed run of `BH` and the
client run of its re-split, a virtual run.

**The server inventory.** The proposed `BH` transfer uses B28 items 1–7 as read in LLP 0156 B22. The proposed comparison needs corresponding rows at `L` for
`BH` and `B` with matching key and member markers. The step adds
no ID, pending unit, row or pair. Item 7 has the observation of
LLP 0159 B25.

**The keys and members on the client.** These facts add to facts 1–23
of B25–B31. Each reads only the program state and the bytes of the row
that it completes.

24. **The marker at a key or a member.** The proposed transfer uses facts 21 and 22 at index 0 of a pair
    and at a Set-list index. The parse of the row at
    `L` revives the marker by case `n`
    (`Source packages/react-client/src/ReactFlightClient.js:3252@f732f2ad70f3`)
    and writes the BigInt back to the index (6531–6532). It adds no
    dependency to the list group.
25. **The construction.** The proposed transfer uses the construction case of B25 fact 8.
    With the same list,
    `new Map` and `new Set` add each key and member once, in the order
    of the list, because the keys and members are distinct by SameValue
    and `CanonicalizeKeyedCollectionKey` keeps each BigInt (LLP 0159
    B25). The proposed comparison requires the same size, keys, members
    and order across the two runs.

**Program state.** The program state of B31, with each BigInt key and
member of a decoded collection added, compared by SameValue.

**Proposed `ST-F` transfer for `MRGH`.** The proposed transfer of `ST-F` from B25 concerns completed runs of an input `BH` of `MRGH`, with the program state above. The slice obligation also compares the key and member writes
and the constructions.

*Prose derivation.* The argument of `ST-F` in B31, with facts 24 and 25 at
the
parse of each row at `L` and at the release of `L`. With the same
program state before a completion, the completion has the same effects
in both runs. A hint row changes none of this.

**The client run of the re-split and the route through `D`.** As in
B28, with LLP 0159 B25 and LLP 0161 B18 added to the client lemmas.
They read the pinned client and the rows of `w0`, and no host write
result, server schedule or server state other than the rows.

**The lookups.** The proposed virtual B30 transfer for `MRGH` uses the following frame: no string
of a hint model begins with `$` (KH3 of LLP 0156 B13), so the hint path
calls no writer on a decoded collection, and the readings of Part 1
for B30 describe the open comparison of the container with `≈` of `B`.

**Proposed claim.** The B5–B8 transfer to establish concerns `MRGH` with a program of `Π`, `ΠL` or `ΠN`
and `≈` of B5 for the base input, for the container only, under the
premises of Part 2, with code of `PB` that can make the lookups of B30
and the comparisons of Part 3. Take an input `BH` of `MRGH`, a
program, code of `PB` with `T`, and two schedules that complete and
satisfy `RS`, with H1–H3 and `FA` for `ΠN`. The proposed comparison requires equality of the two sampled host observations of the container.

*Prose derivation.* `ST-F` for `MRGH`, the client run of the re-split
and the
route are premises for the proposed root grant, Lemmas N, O, NN and
S, L1–L3, site and chunk delivery, `RJ` and `EX`. The proposed B5 and
B30 comparison uses `≈` of `B` as in B25 and the readings of Part 1. LLP 0156 B22 step 7
carries the observation of `B` to `BH`. The proposed B6–B8 transfer targets equality of sampled host observations, with the hint writes outside the container as in
B25.

**Part 3: loose and relational comparisons of a BigInt.** B31 reads a
BigInt scalar only by `===` and `!==` with a literal. That limit was a
choice of scope, not a missing fact. The row of B5 already admits a
scalar that is not a BigInt with a BigInt literal by all eight
operators, and those operators take the same steps. This part widens
the comparison row of B5: a BigInt scalar `x` can also be compared with
a literal `ℓ`, in either order, by `==`, `!=`, `<`, `<=`, `>` and `>=`.

**The literals.** `ℓ` is a `Literal` of the specification: `null`,
`true`, `false`, a numeric literal or a string literal (B30 item 2). A
numeric literal is a nonnegative Number, which is `+∞` when it is
beyond the range of the Number type, or a BigInt such as `5n`. No
literal is `NaN`, `undefined` or a symbol.

**Value-only.** By B30 fact 7 on the two primitive operands `x` and
`ℓ`:

- **`==` and `!=`.** `IsLooselyEqual` gives `BigInt::equal` for a
  BigInt literal. For a string literal it applies `StringToBigInt` to
  the literal and gives `false` when that is `undefined`, otherwise
  `BigInt::equal`. For `true` or `false` it applies `ToNumber`, which
  gives `1` or `+0`, and then compares as for a Number. For a Number it
  gives `false` when the Number is not finite, otherwise it compares the
  mathematical values. For `null` it gives `false`. `!=` negates the
  result.
- **`<`, `<=`, `>` and `>=`.** By B30 fact 7, `x < ℓ` and `x >= ℓ`
  call `IsLessThan(x, ℓ)`, and `x > ℓ` and `x <= ℓ` call
  `IsLessThan(ℓ, x)`. With the literal on the left, `ℓ < x` and
  `ℓ >= x` call `IsLessThan(ℓ, x)`, and `ℓ > x` and `ℓ <= x` call
  `IsLessThan(x, ℓ)`. `IsLessThan` has the same steps for a BigInt and
  a string in either position. It returns each operand unchanged from
  `ToPrimitive`. For a string literal it applies
  `StringToBigInt` to the literal, gives `undefined` when that is
  `undefined`, and otherwise compares by `BigInt::lessThan`. For the
  other literals it applies `ToNumeric`, which keeps `x` and a BigInt
  literal, and gives `+0` for `null` and `false`, `1` for `true` and
  the Number itself for a Number. Two BigInts compare by
  `BigInt::lessThan`. A BigInt and a Number compare by their
  mathematical values, after the steps for `NaN`, which no operand
  here is, and for the infinities. `<` and `>` give `false` for
  `undefined`, and `<=` and `>=` give `false` when the call returns
  `true` or `undefined`.

Each step is a function of the two values. No step applies `ToNumber`
to a BigInt or a symbol, so no step throws, and no step calls a
function of the program or writes a value. `StringToBigInt` of a string
literal makes a BigInt from fixed code. The allocation premise of
LLP 0126 B3 covers that value, as LLP 0159 B24 item 5 reads it for the
BigInts of the input.

**Proposed congruence.** The comparison requires SameValue BigInts `x1` and `x2`
(B31 Part 1 for a value, Part 1 above for a key or a member), so they
are the same value of the language (B30 fact 6). The literal is the
same code. Under those premises the operator cases would match booleans.

**`T`.** No step of these comparisons throws on the admitted operands.
So `T` of B2 item 8 adds no check for them.

**What Part 3 changes.** The comparison row of B5 admits all eight
operators for every scalar, a BigInt included, with a literal in
either order. The comparison form of B30 item 2 follows that row. The
argument uses only that the two operands of a comparison are SameValue
in the two runs, the premise to establish from B5 for each lift. The proposed extension concerns the inputs of `D` and the
transfers of B11–B32 with the same `≈`, for the container where the
lift is for the container. In a lift whose inputs have no
BigInt it adds no case. Nothing else changes. These stay undeclared on
a BigInt in B32: `String`, `toString`, `toLocaleString`, a template
substitution, `+`, a conversion to a Number such as `Number(x)` or
unary `+`, arithmetic, unary minus, a property read, and a BigInt as a
child, as text or as the key of an element. B33 admits `String(x)`, a
substitution of an untagged template and `+` with a text operand for
a BigInt from a declared read, and nothing else of this list. As
B32 stated it, B5 declared a comparison only with a literal, by
scope. B34 adds the comparison of two read scalars of B30 item 2, a
BigInt included, because B30 fact 7 makes each operator a function of
two primitive values.

**What B32 does not claim.** The paragraphs of B31 hold with `BH` in
place of its input. In addition, B32 does not claim that the texts of
the keys of one Map are distinct, or any fact about the value that
authored code passed to `set`, `add` or a constructor. It claims no
result for `delete` or the other methods of B30, or for a lookup with
an object argument. It adds no `use` operand class, no element kind, no
text form, no key rule and no ruling. B33 adds the text forms. It does not claim that `BH` is in
`D`, a replay of the erased run, or any host effect of a hint.

**Limits.** Each names its first missing obligation.

- **Inputs outside `MRG`.** As in the list beyond B25 of LLP 0159. An
  array hole needs an observation rule for holes.
- **Other reads of a BigInt.** Conversion, arithmetic and property
  reads need a row of B5 for that operation. B33 admits the text
  forms. B34 adds the comparison of two read scalars.
- **Lookups and the other limits.** As in the limits of B29 and B30.

### B33: BigInt decimal text

Prose-only. B31 and B32 read a BigInt by the kind tests, the
comparisons with a literal and as a lookup argument, and never as
text. This section widens B2 item 7 and the rows of B5 with three text
forms of a BigInt from a declared read: `String(x)`, a substitution of
an untagged template, and a binary `+` with a text operand. The source cases explain the proposed congruence on inputs of
`D` under SG and B1–B4, and the proposed transfers to `MRIH` and
`MRGH`. For
the language facts it reads the ECMAScript specification: the 2025
edition and the current draft, which state these steps in the same
way. No model result is a premise. No model run checks the text.

**The admitted BigInts.** An **admitted BigInt** is a read scalar of
B30 item 2 that is a primitive BigInt: a BigInt value of `MRI` read by
`x.k`, `a[i]`, the iteration row of a Map or `use(c)`, a BigInt key of a
Map entry or a BigInt member of a Set of `MRG` read by the iteration
rows of B5, the result of a `get` of B30, an element of a
`BigInt64Array` or a `BigUint64Array` read by B36, or the result of
`getBigInt64` or `getBigUint64` of B37, each also with a read scalar
operand of B38 or a read scalar byte order of B39. No other BigInt is
admitted. A BigInt literal such as `5n` is fixed code, and a string
literal gives the same text, so it is not admitted, by scope. B5
declares no arithmetic, unary minus, `BigInt` call, `Object(x)` or
method of a BigInt, so no admitted BigInt comes from one, and none is
a wrapper object.

**The text forms.** Let `x` be an admitted BigInt.

1. **`String(x)`.** A call of the global `String`, with no `new`, with
   the one argument `x`.
2. **Template substitution.** An untagged template literal with `x` as
   a substitution. Each other substitution is text of B2 item 7 or an
   admitted BigInt.
3. **`+` with a text operand.** A binary `+` with `x` as one operand
   and text of B2 item 7 as the other operand.

Each form gives a string, which is text of B2 item 7. So it can be a
string child, a part of a larger concatenation, or an argument of a
lookup of B30. A `+` of `x` and an operand that is not text is not a
form. With a BigInt it is arithmetic. With a Number, a boolean, `null`
or `undefined`, `ToNumeric` gives a Number for that operand, and step
5 of `ApplyStringOrNumericBinaryOperator` throws a `TypeError` because
the types differ. With a symbol, `ToNumeric` throws a `TypeError`
through `ToNumber` at step 3 or 4, before step 5 (fact 5). So `x + y + 's'` is outside, because its inner `+` has no
text operand, and `'s' + x + y` is a form, because each `+` has a
string on the left. A tagged template is not a form: it calls its tag
function with the strings and the raw values.

**Language facts.** The specification gives these facts:

1. **`ToString`.** `ToString` of a BigInt returns
   `BigInt::toString(x, 10)` (step 8). It applies `ToPrimitive` and
   reads a property only for an object (steps 9–12), so for a
   primitive BigInt it does neither.
2. **Decimal text.** `BigInt::toString(x, 10)` returns `-` followed by
   the text of `-x` for `x < 0`. Otherwise it returns the digits of `x`
   from `0123456789`, with no leading zero for a value other than
   zero. It is a function of the mathematical value of `x`, does not
   throw and calls no function. It is the text of LLP 0159 B24 fact 1,
   which the server writes after `$n` in the marker of `x`.
3. **`String`.** `String(value)` with `NewTarget` undefined and a
   value that is not a symbol returns `ToString(value)` (steps 2.b and
   3).
4. **Template.** The evaluation of a substitution template applies
   `GetValue` and then `ToString` to the value of each substitution,
   with no `ToPrimitive`, and returns the string-concatenation of the
   head, the substitutions and the spans in order. A substitution that
   is an object would reach `ToPrimitive` with hint string inside
   `ToString`, but no admitted value is an object.
5. **`+`.** `ApplyStringOrNumericBinaryOperator` for `+` applies
   `ToPrimitive` to both operands. On a primitive it returns the value
   unchanged (step 2), and reads no `Symbol.toPrimitive`, `valueOf` or
   `toString`. When either result is a string, it applies `ToString` to
   both and returns the string-concatenation. Otherwise it applies
   `ToNumeric` to the left operand at step 3 and to the right operand
   at step 4. `ToNumeric` returns a BigInt unchanged, applies
   `ToNumber` to every other primitive and throws a `TypeError` for a
   symbol. Step 5 throws a `TypeError` when one result is a BigInt and
   the other a Number.
6. **No program call.** Facts 1–5 on an admitted BigInt and a string
   read no property, so they read neither `BigInt.prototype.toString`
   nor `Object.prototype`. They call no function of the program and
   write nothing. The one binding that the forms read is the global
   `String` of form 1.

**SG.** `String(x)` reads the global binding `String`. It is a data
property of the global object with `[[Writable]]` true (clause 18 for
the properties of clause 19), so the language does not fix it, and IN
and A3, as they are stated, do not name it. SG of B2 item 3 reads it
as the unmodified built-in `String` of the client realm. B2 item 7
reads the same binding for `String(n)`, and B30 for `String(i)`. SG
is a premise of B2 for every `String` call of code of `PB`, for
`Array.isArray` and for `instanceof Date` (B35), and B33 reads it. The template and `+` forms read no
binding. No form
reads the client `BigInt.prototype.toString`, so B33 adds no premise
on it, and the server premise of LLP 0159 B24 item 4 does not change.

**Allocation.** Each form makes a string: the decimal text of `x` and
each concatenation that holds it. The language bounds a string at
`2^53 - 1` code units. The decimal text of `x` is two code units
shorter than the marker that the server made for `x` (fact 2), but a
concatenation can be longer than any string of the input. The
allocation premise of LLP 0126 B3 covers these strings, as LLP 0159
B24 item 5 reads it for the strings of the input. A host that cannot
make one of them is outside the class.

**Claim.** Take two completed schedules of one input of `D` under `Π`,
`ΠL` or `ΠN`, and code of `PB` with `T` and SG, and `NC` of B40 for a
`String(n)` part whose text the language does not fix. The proposed B33 correspondence would match each text form’s string at corresponding positions in both runs.

*Prose derivation.* B6 and the claim of B30 put the form at the same
position of
the code in both runs, with the same branch tests and traversal steps.
`x` is the result of a declared read, so the proposed comparison needs SameValue BigInts from its
two runs: B31 Part 1 for a value, B32 Part 1 for a key or a member and
the claim of B30 for a `get`. By fact 6 of B30 they are the same value
of the language. The proposed induction on the text expression needs equal values
for its other operands and substitutions: text of
B2 item 7 by B5 and this claim, and an admitted BigInt as above. Under
SG facts 1–5 make each form a
function of these values, with no throw, no program call and no write
(fact 6). These cases explain the proposed equality of the strings.

**Readings.** These are the facts that follow, and the facts that B33
does not claim:

- **B2.** Item 7 admits the three forms (B2). Items 1–6 and 8 do not
  change. A BigInt is never a child, only its text inside a string
  child. The key of each element is still an index or a literal, and
  never text of a key or a member. A string is not a chunk, so no form
  is a `use` operand.
- **`T`.** No step of facts 1–5 throws on an admitted BigInt and a
  string, given the allocation premise of LLP 0126 B3 for the decimal
  text and each concatenation (Allocation above, B2 item 8). So `T`
  of B2 item 8 adds no check for the forms. A `+` that can throw a
  `TypeError` is not a form.
- **B5 and Map key display.** The comparison row of B5 adds
  `String(x)` and the concatenations with an admitted BigInt part. The
  row for Map entries uses a key as text when `typeof` gives `string`,
  `number` or `bigint`, and the row for Set members uses a member in
  the same way, so a BigInt member of a Set is text by the same forms.
  Neither row adds a form to B2 item 7. So for `MRG` code can show a BigInt key or member as
  `String(k)`, as a template substitution or after a string by `+`.
  The texts of keys of different types need not be distinct: `1n`, `1`
  and `'1'` all give `'1'`. B33 does not claim distinct texts, and B2
  item 6 never takes the key of an element from them.
- **B30.** The text forms reach a lookup only through the forms of B30
  item 2: `String(x)` is a BigInt as text, and a concatenation with an
  admitted BigInt part is a concatenation of B2 item 7. The proposed extension of B30’s SameValue closure to these text forms uses the argument above. The text is a
  string, so it finds only a string key or member: `m.get(String(k))`
  for the key `1n` finds the key `'1'` if the Map has one, and never
  the key `1n` or `1`. B33 adds no other argument form. `String` of a
  boolean, `null`, `undefined` or a string, a number as a substitution
  or a `+` operand, and every other conversion stay outside item 2.
- **B3, `RJ`, `EX` and B4.** A form is a step of a render. It runs no
  code of the program, makes no registration, and reads and writes no
  chunk field and no decoded slot (fact 6). So B3, `RJ`, `EX` and B4
  do not change.
- **B6–B8, B16 and B17.** The derivation of B6 has the forms as
  operations of B2 item 7, whose congruence is the proposed obligation above. The commit
  argument of B7 would use matching text at each host constructor. The nodes of `ΠL` and `ΠN` read `v` only
  by declared reads. The proposed extension of B8, B16 and B17 uses the forms for every
  input of `D`.

**Carries.** Each identifies the scope of a proposed transfer:

- **Inputs of `D`.** B8, B16 and B17, for `Π`, `ΠL` and `ΠN`. The
  inputs of `MRI` and `MRG` have admitted BigInts, and so has an input
  with a `BigInt64Array` or a `BigUint64Array` (B36), or with a
  `DataView` read by `getBigInt64` or `getBigUint64` (B37). An input
  with no BigInt gets no case.
- **The other carries of B11–B30.** The explanation uses only that the two
  values of an admitted BigInt are SameValue in the two runs, which
  the scalar row of B5 gives for each lift that reads B5, as in B32
  Part 3. For those lifts the proposed comparison retains the same `≈` and assumes SG and the allocation premise. In a lift whose inputs have no BigInt
  B33 adds no case.
- **The virtual carries for `MRIH` and `MRGH`.** B31 Part 2 and B32 Part 2
  describe the proposed B5 comparison for the container with `≈`
  of `B` and the proposed transfer of L1–L3 to the actual run
  through `ST-F` and the client run of the re-split. In the
  actual run each BigInt is written by case `n` at the parse of its
  holder (facts 21 and 22 of B31, fact 24 of B32), and the proposed `ST-F` transfer needs matching BigInt writes in
  the virtual run. No string of a hint model begins with `$` (KH3
  of LLP 0156 B13), so the hint path writes no decoded slot. The forms
  read only admitted BigInts and text of B2 item 7, which those parts
  give for the container. The proposed B33 transfer concerns the container for `MRIH` and
  `MRGH` under B31 Part 2, B32 Part 2 and SG. B33 does not claim that these inputs are in `D`, a replay
  of the erased run, or any host effect of a hint.

**What B33 does not claim.** That the texts of values of different
types, or of the keys of one Map, are distinct. Any fact about a raw
BigInt child, `toString`, `toLocaleString`, `Intl`, a BigInt literal
as text, a number as a substitution or a `+` operand, or any host
effect. B33 adds no `use` operand class, no element kind, no key rule
and no ruling.

**Limits.** Each names its first missing obligation.

- **A raw BigInt child.** It needs a child row of B2 item 2 for a
  BigInt and the text conversion of the pinned React DOM client for
  it.
- **Methods and object coercion.** `x.toString()`, `toLocaleString`,
  `Object(x)` and a wrapper object need a premise on `BigInt.prototype`
  of the client, as LLP 0159 B24 item 4 states one for the server, and
  a row of B5 for a property read.
- **Conversion to a Number and arithmetic.** `Number(x)`, unary `+`,
  unary minus and arithmetic need a row of B5 for that operation. Unary
  `+` throws a `TypeError` on a BigInt, which `T` would exclude.
- **Tagged templates.** They need the tag function in the renderer
  class.
- **Element keys from keys and members.** They need a key rule in B2
  item 6 with distinct texts. `1n`, `1` and `'1'` give the same text.
- **New `use` operands.** A text is not a chunk. A `use` operand from a
  BigInt needs an operand class of B2 item 5.
- **The other limits.** As in the limits of B30–B32.

### B34: Comparisons of two read scalars

Prose-only. B5 up to B33 compares a scalar only with a literal. That
limit was a choice of scope (B32 Part 3). This section widens the
comparison rows of B5: two read scalars can be compared by `===`,
`!==`, `==`, `!=`, `<`, `<=`, `>` and `>=`. The source cases explain proposed comparison congruence on inputs
of `D` under B1–B4 and identify the earlier lifts used by the proposal. For the language facts it
reads the ECMAScript specification: the 2025 edition and the current
draft, which state these steps in the same way. No model result is a
premise. No model run checks the comparisons.

**The admitted comparisons.** A comparison of B34 is an expression
`x op y` in code of `PB`, where `op` is one of the eight operators
and each of `x` and `y` is a read scalar of B30 item 2. A read scalar
is a value that is `undefined`, `null`, a boolean, a number, a BigInt
or a string, and that is the result of a declared read of that item:
`x.k`, `a[i]`, `a.length`, `m.size`, `s.size`, the key or the value of
a Map entry, a member of a Set, `r.done`, `r.value`, `b.size`,
`b.type`, `use(c)`, a `get` of B30 or a Date read of B35 items 2–4.
In the inputs of `D` these are:

1. **Numbers.** The numbers of LLP 0107, negative zero, `NaN` and the
   infinities at the value positions of `MRS` (LLP 0159 B22), `NaN`
   and the infinities as Map keys and Set members of `MRK`
   (LLP 0159 B23), the sizes and lengths of the reads above, and the
   results of `getTime`, `valueOf` and the UTC getters of B35.
2. **Strings.** The strings of LLP 0107, the long texts of `MRL`
   (LLP 0159 B20), `b.type` and the result of `toISOString` of
   B35.
3. **Booleans and `null`.** The leaves of LLP 0107 and `r.done`.
4. **`undefined`.** A slot of `MRU` (LLP 0159 B21), an inherited read
   with no value (B27), `x[k]` at a missing key (B42), `r.value` of a surplus site (B5) and a `get`
   with no match (B30).
5. **BigInts.** The values of `MRI` and the keys and members of `MRG`
   (LLP 0159 B24 and B25).

These are not operands of B34:

- **Symbols.** `M` admits registry symbols in the ordinary part
  (LLP 0133). A symbol is a decoded value, but it is not a read scalar
  (B30 item 2), and B5 declares no read of a symbol. So a comparison
  with a symbol operand stays outside, by scope.
- **Objects.** A decoded object, a chunk or a result object. Their
  comparison is an identity test, which B5 does not declare.
- **The other forms of B30 item 2.** A literal is the existing row of
  B5. A traversal index, a list element, the result of a kind test, a
  comparison or a `has`, and text are not read scalars. A comparison
  of one of them with a read scalar stays outside, by scope.

**`T`.** On the decoded values of the input, each operand has a scalar
kind of the list above. The decoded kind is part of `≈` (B5), so this
holds in both runs or in neither. `T` of B2 item 8 is the check that
each operand of each comparison of the code has such a kind on the
fixed input, as B30 item 3 states it for a lookup argument.

**Language facts.** The specification gives these facts. B30 fact 7
states the steps of each operator, and these facts read them for two
read scalars.

1. **Evaluation.** Each operator evaluates its left and then its right
   operand and applies `GetValue` to each. `===` returns
   `IsStrictlyEqual` and `!==` its negation. `==` returns
   `IsLooselyEqual` and `!=` its negation. Both are called with the
   right value first, and on primitive operands both give the same
   result in either order. The relational operators call `IsLessThan`
   in the order of B30 fact 7. No operator reads a binding or a
   property.
2. **Strict equality.** `IsStrictlyEqual` gives `false` when the types
   differ. Two numbers compare by `Number::equal`, so `NaN` is not
   equal to `NaN`, and `+0` and negative zero are equal. Other values
   compare by `SameValueNonNumber`: BigInts by `BigInt::equal`,
   strings by code units, booleans by value, and `undefined` and
   `null` each equal only themselves.
3. **Loose equality.** For one type, `IsLooselyEqual` is
   `IsStrictlyEqual`. `null` and `undefined` are equal to each other.
   A boolean becomes `+0` or `1` by `ToNumber`, so a string against a
   boolean is then a string against a Number. A string against a
   Number becomes a Number by `StringToNumber`, and a string against a
   BigInt becomes a BigInt or `undefined` by `StringToBigInt`, where
   `undefined` gives `false`. A BigInt and a Number give `false` when
   the Number is not finite, and otherwise compare by mathematical
   value. Every other pair, such as `null` and `0`, `undefined` and
   `''`, or a string and `null`, gives `false` with no conversion. The normative optional step for
   `[[IsHTMLDDA]]` applies only to an object.
4. **Relational comparison.** `IsLessThan` applies `ToPrimitive`, which
   returns a primitive unchanged with no property read. Two strings
   compare by code units. A BigInt and a string use `StringToBigInt`
   and give `undefined` when it gives `undefined`. Otherwise
   `ToNumeric` keeps a BigInt and applies `ToNumber` to every other
   primitive: `undefined` gives `NaN`, `null` and `false` give `+0`,
   `true` gives `1`, and a string gives `StringToNumber` of it. Two
   Numbers compare by `Number::lessThan`, which gives `undefined` for
   `NaN` and does not tell negative zero from `+0`. Two BigInts
   compare by `BigInt::lessThan`. A BigInt and a Number give
   `undefined` when the Number is `NaN`, are ordered against an
   infinity by its sign, and otherwise compare by mathematical value.
   `<` and `>` give `false` for `undefined`, and `<=` and `>=` give
   `false` when the call returns `true` or `undefined`.
5. **No throw.** `ToNumber` throws only for a symbol or a BigInt.
   `IsLooselyEqual` applies it only to a boolean and to a string
   against a Number, and `ToNumeric` only to an operand that is not a
   BigInt. No operand is a symbol. `ToPrimitive` of a primitive,
   `StringToNumber` and `StringToBigInt` do not throw. So no step of
   facts 1–4 throws on two read scalars.
6. **Value only.** Facts 1–5 read no property and no binding, call no
   function of the program and write nothing. So each result is a
   function of the two values and of the choice of `RoundMVResult` in
   `StringToNumber`, which B40 fixes or `NC` makes the same. F6 of
   B40 lists the pairs that reach `StringToNumber`.
   `StringToBigInt` of a read string makes
   a BigInt. The allocation premise of LLP 0126 B3 covers that value,
   as LLP 0159 B24 item 5 reads it for the BigInts of the input
   (B2 item 8).

**Proposed comparison.** Take two completed schedules of one input
of `D` under `Π`, `ΠL` or `ΠN` and code of `PB` with `T`. The
comparison needs B40’s `NC` when a comparison reaches
`StringToNumber` of a string whose parse the language does not fix
(F6 of B40). The proposed result matches the boolean at each
corresponding comparison position.

*Proposed induction.* The argument uses well-founded induction of the claim of B30,
with the
comparisons of B34 as forms of B30 item 2 and as branch tests of B5.
The proposed induction needs B6 to align comparison positions,
branch tests and traversal steps. It needs corresponding declared
read results from B5 and corresponding `get` results from B30. Corresponding
scalars are SameValue (the scalar row of B5), so by fact 6 of B30 they
are the same values of the language. By facts 1–6 the operator is a
function of the two values, with no throw, no program call and no
write. This explains the candidate boolean equality.

**Readings.** These are the facts that follow, and the facts that B34
does not claim:

- **Special numbers.** `NaN === NaN` is `false`, `NaN != NaN` is
  `true`, and each relational comparison with `NaN` is `false`.
  Negative zero and `+0` are equal by `===` and `==`, and neither is
  less than the other. So B34 claims that both runs give the same
  boolean, not that a comparison tells a special number apart.
  SameValue of the operands, not the comparison, is the leaf rule of
  `≈`.
- **Mixed types.** `1n == 1`, `'1' == 1`, `'1' == 1n` and
  `null == undefined` and `'1' == true` are `true`, and `1n === 1`,
  `null == 0` and `'0' == null` are `false`. A string compares with a Number or a BigInt by its numeric
  value, and two strings by code units, not by locale. B34 claims only
  that both runs give the same result.
- **Lookup arguments.** The result of a comparison of B34 is a form
  of B30 item 2 (the comparison form). It is a boolean, with proposed equality across the paired runs. These cases explain the proposed extension of B30’s SameValue closure to
  it, and a lookup with it as argument finds only a boolean key or
  member. It is not a read scalar, so it is not an operand of another
  comparison of B34. B34 adds no text form, no key rule, no `use`
  operand class and no element kind: B2 item 7 takes no boolean, the
  key of each element is still an index or a literal (B2 item 6), and
  a boolean is not a chunk.
- **B2.** Item 3: the operators read no global binding, so B34 needs
  no SG. Items 1, 2 and 4–7 do not change. Item 8 adds the kind check
  of the operands above.
- **B3, `RJ`, `EX` and B4.** A comparison is a step of a render. It
  runs no code of the program, makes no registration, and reads and
  writes no chunk field and no decoded slot (fact 6). So B3, `RJ`,
  `EX` and B4 do not change.
- **B6–B8, B16 and B17.** The derivation of B6 has the comparisons as
  branch tests of B5 and as rules, whose congruence is the proposed obligation above. The
  commit argument of B7 does not read them. The nodes of `ΠL` and
  `ΠN` read `v` only by declared reads. The open B8, B16 and B17 transfer would admit
  these comparisons on inputs of `D`.

**Carries.** Each identifies the scope of a proposed transfer:

- **Inputs of `D`.** B8, B16 and B17, for `Π`, `ΠL` and `ΠN`. The standalone roots `SB`
  of B14 and `SX` of B15 are in `D` and are candidates for the proposed B34 transfer.
- **The direct carries.** B11–B13 and B18–B20 describe the proposed B5 transfer for `SR`, `SRH`,
  `SU`, `SUH`, `SW`, `SWH`, `SJ` and `SJH`, with `≈` of their families.
  The explanation uses only that the two operands of a comparison are
  SameValue in the two runs, the B5 premise to establish in each transfer
  as in B32 Part 3. The proposed B34 transfer would reuse their `≈`
  and premises, limited to the container where the lift is for the container.
- **The virtual carries.** B21–B29, B31 Part 2 and B32 Part 2 describe the proposed B5
  transfer for the container with `≈` of the base input `B`, through the slice
  transfers and the client run of the re-split, and L1–L3 for the
  actual run. No string of a hint model begins with `$` (KH3 of
  LLP 0156 B13), so the hint path writes no decoded slot. The
  comparisons require the read scalars from those proposed transfers
  for the container. The proposed extension concerns `MH`, `MXH`, `MBH`, the classes of
  B24, `MRFH`, `MRLH`, `MRUH`, `MRSH`, `MRKH`, `MRIH` and `MRGH`, for
  the container only, under the premises of those parts. B34 does not
  claim that these inputs are in `D`, a replay of the erased run, or
  any host effect of a hint.

**What B34 does not claim.** That `===` or `==` agrees with SameValue
or with a lookup, that a comparison tells negative zero from `+0`, or
that an order of strings is a locale order. No result for a
comparison with a symbol, an object, a chunk or a result object
operand, for a comparison of a read scalar with an operand that is not
a read scalar or a literal, for `Object.is`, `localeCompare`, a sort
or any other method. B34 adds no premise, no `use` operand class, no
element kind, no text form, no key rule and no ruling.

**Limits.** Each names its first missing obligation.

- **Symbols.** A comparison with a registry symbol of LLP 0133 needs a
  declared read of a symbol in B5. A relational operator throws a
  `TypeError` on a symbol in `ToNumber`, which `T` would exclude.
- **Objects.** An identity test between decoded objects needs the
  alias partition as a declared read (B30 limits).
- **Other operand forms.** A comparison of a read scalar with a
  traversal index, text, or the result of a kind test, a comparison or
  a `has` needs a row of B5 for that pair.
- **The other limits.** As in the limits of B30–B33.

### B35: Value reads of a valid Date

Prose-only. B5 up to B34 declares no read of a Date other than the
kind tests of any decoded value. This section adds a kind test and
eleven method reads of a decoded Date to B5. The prose explains a proposed congruence extension for inputs of `D`, with the premises of B1–B4, SG
of
B2 item 3 with the global `Date` added, and the premises `DW` and
`DI` below. It states where the earlier lifts carry them. For the
language facts it reads the ECMAScript specification: the 2025
edition and the current draft, which state these steps in the same
way. B35 adds no input, no wire form and no tree family. No model
result is a premise. No model run checks the reads.

**The Dates of the inputs.** `M` of LLP 0156 B10 admits valid native
Dates with the native `toJSON` at ordinary field, index or result
slots of the ordinary part, as in LLP 0133 and the joint covered
domain of LLP 0134. `MX` and `MB` keep that ordinary part
(LLP 0157 B1, LLP 0158 B1). In the ordinary part of an input of
`D`, a Date can be a record field, dense-array element or whole
Promise result. LLP 0159 B26
and B47 also admit new fresh-tree Dates at the positions of that
family, including Map values. The following positions do not
carry Dates:

- the root `v`, which is a record;
- a Map key or a Set member. LLP 0134 admits no Date through a
  collection list of the ordinary part, and LLP 0159 B26 adds only
  Map values;
- a value in an outcome of a handle, because no item or done job of a
  handle reaches a Date (LLP 0156 B10 item 3). The outcomes are in the
  domain of LLP 0107, which has no Date (LLP 0126 B1, LLP 0157 B1
  item 1), with the Blob leaves of LLP 0158 for `MB`;
- a value of the standalone roots `SB` and `SX`, because LLPs 0127,
  0128 and 0130 admit no Date.

On the client the `D` case of `parseModelString` makes each Date as
`new Date(Date.parse(value.slice(2)))`
(`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`).
`reviveModel` returns that value to the slot of its holder and does
not walk into it
(`Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`).
LLP 0133 B1 gives one Date per materialized slot, with the authored
epoch. LLP 0133 B4, with LLP 0156 B10 and B12 for `M`, puts the native
kind and data of each ordinary Date in `≈`; LLP 0159 B26 gives
kind and epoch for the fresh-tree slots. So corresponding Dates have
the same time value. The authored Date is valid, so that time value
is finite. The invalid whole-result Dates of LLP 0159 B27 are not
Dates of items 2–4 below. B48 reads only item 1 for them. LLP 0159
B28 gives kind and epoch at each slot of a shared valid Date, and B49
reads items 1–4 at each slot.

**The admitted reads.** A Date read of B35 is one of these, in code of
`PB`:

1. **Kind test.** `x instanceof Date` on a value that the code reads
   by B5. It reads the global `Date`.
2. **Time value.** `d.getTime()` and `d.valueOf()`.
3. **ISO text.** `d.toISOString()`.
4. **UTC fields.** `d.getUTCFullYear()`, `d.getUTCMonth()`,
   `d.getUTCDate()`, `d.getUTCDay()`, `d.getUTCHours()`,
   `d.getUTCMinutes()`, `d.getUTCSeconds()` and
   `d.getUTCMilliseconds()`.

In items 2–4, `d` is a decoded Date that the code reaches from its
props or from the result of a `use` position by the declared reads
`x.k`, `a[i]` or `use(c)` of B5. The method is read by its property
name on `d` and called on `d` with no argument. There is no optional
call, no `call`, `apply` or `bind`, and no method that code stores
apart from its receiver. A property read of a Date other than the
method read of such a call is not declared.

**Result closure.** The result of item 1 is a kind test of B5. The
result of each read of items 2–4 is a read scalar of B30 item 2: a
number for items 2 and 4 and a string for item 3. B35 adds these reads
to the list of declared reads in B30 item 2. So a result can go only
where B2, B5, B30 and B34 already let a read scalar go:

- a comparison with a literal by the row of B5, or with another read
  scalar by B34;
- text of B2 item 7: the string of item 3 as a string from a declared
  read, and a number of items 2 and 4 only through `String(n)`, also
  in a concatenation;
- an argument of a lookup of B30, by the read scalar form or by a form
  that uses it.

A result is not the key of an element, which stays an index or a
literal (B2 item 6), not a `use` operand and not an element kind. B35
adds no text form, key rule, `use` operand class or element kind.

**Premises.**

- **SG.** B2 item 3 reads the global `Date` of the client as the
  built-in `Date`, as it reads `Array` and `String`. Item 1 reads that
  binding. The client reads the same binding, and `Date.parse` on it,
  at the line above. LLP 0133 takes that revival under unmodified
  relevant intrinsics. B35 reads SG for that binding too, and IN for
  `Date.parse`. So each decoded Date is made by the built-in `Date`.
- **IN.** IN of LLP 0160 B1 keeps the intrinsics unmodified. B35 reads
  it for `%Date%` and `%Date.prototype%`: `%Date%` has no own
  `Symbol.hasInstance`, `Date.parse` is the built-in function, and the
  eleven methods of items 2–4 are the built-in functions. Their properties are writable (clause 18), so
  the language alone does not fix them.
- **No own property.** A decoded Date has no own property. The
  constructor makes none (facts 1 and 7). The client returns the Date
  to its slot and writes no property on it. A reference path never
  goes through a Date (LLP 0133 B1), so no `parentObject[key]` of
  `WS` has a Date as its parent. The program writes no decoded value
  (B1 item 3), and no component writes a value that it can reach
  (B2 item 3). With `DW` for React, a decoded Date keeps no own
  property and keeps `%Date.prototype%` as its prototype, so the method
  read of items 2–4 finds the property of `%Date.prototype%`.
- **`DW`, no change to a decoded Date.** No step of React writes the
  `[[DateValue]]` of a decoded Date, defines, changes or deletes an
  own property of it, or changes its `[[Prototype]]`. This is a
  premise about React, as `RW` is. This LLP does not search the
  reconciler for such a step. For the client it is `WS`, and for the
  program and the components it is B1 item 3 and B2 item 3.
- **`DI`, one ISO text per time value.** The client `toISOString` is a
  fixed function of the time value: it gives the same string for the
  same time value in both runs. Fact 4 does not give this. The
  specification states the result only as a String representation of
  the time value in the Date Time String Format, and that format can
  represent one time value by more than one string. `DI` is a premise
  only for item 3.

**`T`.** On the decoded values of the input, the receiver of each read
of items 2–4 is a decoded Date. The decoded kind is part of `≈`
(B5), so this holds in both runs or in neither. `T` of B2 item 8 is
the check that each Date read of the code has such a receiver on the
fixed input. Item 3 makes a string of at most 27 code units. The
allocation premise of LLP 0126 B3 covers it, as B2 item 8 reads it.

**Language facts.** The specification gives these facts:

1. **Date objects.** A time value is a finite integral Number from
   `-8.64 × 10^15` to `8.64 × 10^15` or `NaN`. `new Date(n)` with a
   Number `n` sets `[[DateValue]]` to `TimeClip(n)` and makes the
   object by `OrdinaryCreateFromConstructor` with
   `%Date.prototype%`. A Date instance is an ordinary object with a
   `[[DateValue]]` slot that inherits from `%Date.prototype%`.
2. **`Date.parse`.** A string that conforms to the Date Time String
   Format, expanded years included, is parsed by that format, and a
   string with out-of-bounds elements gives `NaN`. Every element of
   the format, `sss` and the UTC offset `Z` included, is fixed, so a
   conforming string gives one time value. Other strings can fall back
   to implementation-specific heuristics.
3. **Writers.** Only the constructor and the setters write
   `[[DateValue]]`: `setTime`, `setMilliseconds`, `setSeconds`,
   `setMinutes`, `setHours`, `setDate`, `setMonth`, `setFullYear`,
   their `setUTC` forms and `setYear` of Annex B.
4. **The methods.** Each method of items 2–4 performs
   `RequireInternalSlot(d, [[DateValue]])`, which throws a `TypeError`
   for a value that is not a Date, and reads `tv = d.[[DateValue]]`.
   `getTime` and `valueOf` return `tv`. For a `tv` that is not `NaN`
   the UTC getters return `YearFromTime(tv)`, `MonthFromTime(tv)`,
   `DateFromTime(tv)`, `WeekDay(tv)`, `HourFromTime(tv)`,
   `MinFromTime(tv)`, `SecFromTime(tv)` and `msFromTime(tv)`, which
   are arithmetic on `tv` alone. `toISOString` throws a `RangeError`
   when `tv` is `NaN` or its year cannot be represented in the format.
   Otherwise it returns a String representation of `tv` in the Date
   Time String Format on the UTC time scale, with all format elements
   and `Z`. It does not state which string when the format has more
   than one for `tv`. An expanded year has
   six digits, and the years of the time range are from -271821 to
   275760 (the examples of the expanded years), so a finite `tv` never
   gives the second `RangeError`.
5. **`instanceof`.** `InstanceofOperator` reads
   `Symbol.hasInstance` of `Date`. With no own property it finds
   `Function.prototype[Symbol.hasInstance]`, which is not writable and
   not configurable, and that calls `OrdinaryHasInstance`. That gives
   `false` for a value that is not an object. For an object it reads
   `Date.prototype`, which is not writable and not configurable, and
   walks the prototype chain of the value.
6. **Local time and the clock.** The local getters, such as
   `getFullYear` and `getHours`, and `getTimezoneOffset` apply
   `LocalTime`, which reads the system time zone. `toString`,
   `toDateString` and `toTimeString` use `ToDateString` or
   `LocalTime`. The contents of `toLocaleString`,
   `toLocaleDateString` and `toLocaleTimeString` are
   implementation-defined or come from ECMA-402. `Date.now()`, `Date()`
   and `new Date()` with no argument read the current time.
7. **Conversion of a Date.** `ToPrimitive` of a Date calls
   `Date.prototype[Symbol.toPrimitive]`, which treats the `default`
   hint as `string`. So `String(d)`, a template substitution `${d}`
   and `d + ''` call `toString`, which applies `LocalTime` (fact 6).

The draft states facts 1–7 with renamed variables and no change of
step.

**Proposed congruence.** Take two completed schedules of one input of `D` under `Π`,
`ΠL` or `ΠN`, and code of `PB` with `T`, SG, `DW`, and `DI` for item
3. The open obligation compares each Date read at corresponding positions
in both runs.

*Source explanation.* The proposed transfer uses B6 and B30 to align
read positions, branch tests and traversal steps in both runs. Item 1: the decoded kind is part of `≈`. Under SG,
IN and A3 the global `Date`, its `Symbol.hasInstance` and its
`prototype` are fixed, and the prototype chain of a value is fixed by
its kind, with `DW` for a decoded Date. So by fact 5 the result is the
same. Items 2–4: the receiver
of each run is a decoded Date at the same authored position, reached
by declared reads that B5 makes congruent. Its time value is the same
in both runs by `≈`. It is finite, so no step throws (fact 4). By the
premise on own properties, the method read finds the property of
`%Date.prototype%`, which IN makes the built-in method. The Date is
made in the parse of its holder, before the status of the chunk that
holds it is set (B4). By `DW`, `WS`, B1 item 3 and B2 item 3 no step
writes its `[[DateValue]]` after that, and fact 3 names the steps
that can. So its time value at the read is the
value of `≈`. By fact 4 `getTime`, `valueOf` and the UTC getters are
functions of that value, and by `DI` so is `toISOString`. These are the method cases of the proposed
result comparison.

**Readings.** These are the facts that follow, and the facts that B35
does not claim:

- **Results.** The results are read scalars of B30 item 2. The arguments
  of B30 and B34 use only that corresponding read scalars are SameValue,
  and would use the proposed Date result correspondence for comparisons
  under B5 or B34, `String` under B2 item 7 and lookups under B30. A time value is never
  `NaN` for a Date of `D`.
- **Date identity.** LLP 0133 B4 gives the same alias partition of the
  Dates in both runs. B5 declares no identity test, so `d1 === d2`,
  `d1 == d2` and a Date as a key or member stay outside, by scope. Two
  slots of one authored Date are two decoded Dates (LLP 0133 B1,
  R-092). So an identity test would not tell authored aliasing, even
  where both runs agree.
- **Invalid Dates.** `M` admits only valid Dates. For an invalid Date
  LLP 0133 B1 gives `null` in a nested slot, which is not a Date, and
  `"$Dnull"` for a bare result, whose `Date.parse` uses the fallback of
  fact 2. B35 claims nothing for them.
- **Setters.** A setter writes `[[DateValue]]` (fact 3), so it is a
  write of a value that the component can reach, which B2 item 3
  excludes. `DW` excludes it for React.
- **Local time and locale.** The reads of fact 6 depend on the system
  time zone, the clock or the locale, which are ambient values of
  B2 item 3. Two runs on one host can agree on them, but B35 claims
  nothing for them. A conversion of a Date by fact 7 is one of them.
- **Other forms.** A Date is not a read scalar. So it is not an
  operand of a comparison of B5 or B34, not an argument of B30, and
  not text or a child. `toJSON`, `toUTCString`, `toGMTString`,
  `Date.parse`, `Date.UTC` and the other methods and properties of a
  Date are not declared. They need a row of B5.
- **B2.** Item 3: SG now also covers the global `Date`. Item 8 adds
  the receiver check above and the string of item 3. Items 1, 2 and
  4–7 do not change.
- **B3, `RJ`, `EX` and B4.** A Date read is a step of a render. It runs
  no code of the program, makes no registration, and reads and writes
  no chunk field and no decoded slot. So B3, `RJ`, `EX` and B4 do not
  change.
- **B6–B8, B16 and B17.** The derivation of B6 has the Date reads as
  declared reads and as branch tests of B5, whose congruence is the proposed obligation above. The commit argument of B7 does not read them. The nodes of
  `ΠL` and `ΠN` read `v` only by declared reads. So B8, B16 and B17
  are proposed for inputs of `D` using the Date reads.

**Carries.** Each identifies the scope of a proposed transfer:

- **Inputs of `D`.** B8, B16 and B17, for `Π`, `ΠL` and `ΠN`. The
  roots `SB` and `SX` have no Date, so items 2–4 do not run on them
  under `T`, and item 1 gives `false` in both runs.
- **The direct carries.** The inputs of `SR`, `SRH`, `SU`, `SUH`,
  `SW`, `SWH`, `SJ` and `SJH` have no Date. No family of these inputs
  admits one in a root, a yield or a return (LLP 0126 B1, LLPs 0145
  and 0147–0154, LLP 0156 B1), and LLPs 0145 and 0147 name a Date as
  outside their returns. So items 2–4 do not run on them under `T`, and item 1
  would give `false` in both runs from the kind in their `≈`, under SG
  and IN. This is the proposed B35 case for these inputs, for the
  container where the lift is for the container.
- **The virtual carries.** B21–B29, B31 Part 2 and B32 Part 2 give B5
  for the container with `≈` of the base input `B`, through the slice
  transfers and the client run of the re-split, and L1–L3 for the
  actual run. The state of B21 includes each slot of a decoded object
  and each chunk whose value is a Date. No string of a hint model
  begins with `$` (KH3 of LLP 0156 B13), so the hint path makes no
  Date and writes no decoded slot. Each Date of the container is made
  from the same holder row in the actual and the virtual run, and
  `≈` of `B` gives its kind and time value. The proposed extension concerns
  `MH`, `MXH`, `MBH`, the classes of B24, `MRFH`, `MRLH`, `MRUH`,
  `MRSH`, `MRKH`, `MRIH` and `MRGH`, for the container only, under
  the premises of those parts, SG, `DW` and `DI`. B35 does not claim
  that these inputs are in `D`, a replay of the erased run, or any
  host effect of a hint. B47 gives the container carry for `MRDH`,
  B48 for `MRDNH` and B49 for `MRDSH`.

**What B35 does not claim.** That a decoded Date is the authored Date
object, that two slots of one authored Date are one Date, that
`toISOString` gives the string that the server sent, or that a local
getter gives the same result in both runs. No result for an invalid
Date, a setter, a Date conversion, a Date operand of a comparison or a
lookup, `toJSON`, `toUTCString` or another method. B35 adds no wire
form, no tree family, no `use` operand class, no element kind, no
text form, no key rule and no ruling.

**Limits.** Each names its first missing obligation.

- **Dates in other positions.** A Date in a collection, an outcome or
  a fresh tree outside LLP 0159 B26–B28 needs a family that admits
  the site, with its walk, delivery and `≈`. A Date receiver reached
  outside the paths of items 2–4 needs a declared receiver path.
- **Invalid Dates.** B48 admits the invalid Dates of LLP 0159 B27
  with the kind test only. A read of their time value needs a row of
  B5 under DN, as B48 states.
- **Date identity.** An identity test needs the alias partition of
  LLP 0133 B4 as a declared read, as for the other objects (B30
  limits).
- **Local time and locale.** A local read needs a host premise that
  fixes the time zone and the locale across the runs, and a row of B5.
- **Other methods.** `toUTCString`, `toJSON` and the other methods need
  a row of B5 for that method.
- **The other limits.** As in the limits of B30–B34.

### B36: Length and element reads of a typed array

Prose-only. B5 up to B35 declares no read of a binary leaf other than
the kind tests of any decoded value. This section adds three reads of
a decoded typed array to B5: `t.length`, `t.byteLength` and the
element read `t[i]` with an index in bounds. The prose explains a proposed congruence extension for inputs of `D`, with the premises of B1–B4, SG
of
B2 item 3 with the typed-array globals of the client decoder added,
and the premises `TS` and `LE` below. It states where the earlier
lifts carry them. For the language facts it reads the ECMAScript
specification: the 2025 edition and the current draft, which state
these steps with the same results. B36 adds no input, no wire form and
no tree family. No model result is a premise. No model run checks the
reads.

**The typed arrays of the inputs.** A **typed array** of B36 is a
value of one of these eleven kinds: `Int8Array`, `Uint8Array`,
`Uint8ClampedArray`, `Int16Array`, `Uint16Array`, `Int32Array`,
`Uint32Array`, `Float32Array`, `Float64Array`, `BigInt64Array` and
`BigUint64Array`. These are the view kinds of the table of LLP 0097
(Model) other than `DataView`. An `ArrayBuffer`, a `DataView` and a
`Float16Array` are not typed arrays of B36. LLP 0107 (Boundary
contract) admits the native ArrayBuffer and view types of LLP 0097 as
leaves. So an input of `D` can hold a typed array at these positions:

- in the ordinary part of the base input: at a field of a record, at an
  index of a dense array, as the result of a Promise, as a Map key or
  value, or as a Set member. One binary leaf can be at several of these
  slots (LLP 0134 B8, the Boundary contract of LLP 0117);
- in an outcome tree of a handle, also as a whole direct binary item
  (LLP 0126 B1 and B2, LLP 0156 B1, LLP 0157 B1 item 1). The roots
  `SU`, `SB` and `SX` of B12, B14 and B15 can have such outcomes.

The fresh trees of `MRF` and its widenings hold no binary leaf: the
grammar of LLP 0159 B19 has none. The part views of a Blob are not
decoded values: only `createBlob` reads them, no `$@` names their
chunks and they are not in `C` (B23).

**The client values.** The dispatch of a binary row selects the
constructor by the tag of the row
(`Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`).
The last part of a row is a `Uint8Array` view of the input chunk
(`Source packages/react-client/src/ReactFlightClient.js:6285@f732f2ad70f3`).
For the tag `o` the value is that view when the row is in one input
chunk, and otherwise a copy that `mergeBuffer` makes in a new
`Uint8Array`
(`Source packages/react-client/src/ReactFlightClient.js:5880@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:5461@f732f2ad70f3`).
For the other ten tags of B36, `resolveTypedArray` uses the buffer of
the input chunk when the row is in one input chunk and its offset is a
multiple of the element size, and otherwise the buffer of such a copy.
It calls the constructor of the tag with that buffer, the offset and
the byte length divided by the element size. It does not convert the
byte order
(`Source packages/react-client/src/ReactFlightClient.js:5484@f732f2ad70f3`).
`resolveBuffer` puts the view in the chunk of the row, or gives it to
the controller of a handle
(`Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`).
So a run of the client has two forms of a typed array:

- a **backed view**, whose buffer is the buffer of an input chunk that
  the transport gave to the client;
- a **copy**, whose buffer is a new buffer that the client made and
  filled before it made the view. That buffer is not resizable
  (fact 3).

The form of a value depends on the byte partition (B21). In both forms
the constructor gets a length, so the view has a fixed length `n / e`,
where `n` is the byte count of the row and `e` the element size
(fact 3). LLP 0097 (Model) gives `n` as the byte length of the
authored view. The byte length of every typed array is its length
times `e` (`InitializeTypedArrayFromArrayBuffer`, `AllocateTypedArray`
and `TypedArrayByteLength`), so `n` is a multiple of `e` and `n / e` is
an integer. The client run of the re-split of B20–B29 has a third form, a
**virtual slice view**: a view of a fresh slice of that construction.
No code writes, detaches or transfers a slice (B21). B36 also takes
each slice with a buffer that no code resizes. A copy can occur in
every run.

LLP 0107 (Boundary contract) compares each binary leaf by its type and
its ordered window. LLP 0097 (Model) states this observation as the
exact native kind, the length and the ordered bytes, not a list of
numbers, and LLP 0126 B1 reads it for the outcomes. The observation
`≈` of B5 includes it. B21 compares a binary value in the same way at
the completion of its row. So corresponding decoded typed arrays have
the same kind and the same ordered bytes `w` at the completion of
their rows.

**The admitted reads.** A typed-array read of B36 is one of these, in
code of `PB`, on a receiver `t` that the code reaches from its props
or from the result of a `use` position by the declared reads of B5:

1. **Length.** `t.length`.
2. **Byte length.** `t.byteLength`.
3. **Element.** `t[i]`, where `i` is a traversal index or a numeric
   literal whose value is a nonnegative integer, and `0 ≤ i` and
   `i < t.length` hold on the fixed input (`T`). The value of a decimal
   literal is fixed by F1 of B40, and otherwise the same under `NC`. A
   BigInt literal such
   as `0n` is such a literal: its key is the decimal text of its
   value, so it reads the element at that index (B38 facts 1 and 3).

The property is read by its name or its index on `t`. There is no
optional access, no method such as `at`, and no other key: no string
key, no key that is a read scalar, and no negative or fractional
index. B38 widens the key to a read scalar under its `T`, and B39
declares the `undefined` result of a canonical key that passes the
gate of its item 2 (a fixed key with no premise, every key under `NC`
of B40) and misses. B2 item 6 now also admits a traversal over a decoded typed
array by index from `0` to `t.length - 1`. Its index is a traversal
index, and the key of each element that it produces is the index as a
string or a literal, as for a dense array.

**Result closure.** The result of each read is a read scalar of B30
item 2. `t.length` and `t.byteLength` give nonnegative integral
Numbers. `t[i]` gives a Number for the nine kinds that are not BigInt
kinds, and a BigInt for `BigInt64Array` and `BigUint64Array`. For
`Float32Array` and `Float64Array` that Number can be `NaN`, negative
zero or an infinity. B36 adds these reads to the list of declared
reads in B30 item 2. So a result can go only where B2, B5, B30 and B34
already let a read scalar go:

- a comparison with a literal by the row of B5, with B31 and B32
  Part 3 for a BigInt, or with another read scalar by B34;
- text of B2 item 7: a Number only through `String(n)`, also in a
  concatenation, and a BigInt only by the forms of B33. B36 adds the
  BigInt elements to the admitted BigInts of B33, whose argument uses only
  that the two values are SameValue;
- an argument of a lookup of B30, by the read scalar form or by a form
  that uses it.

A result is not the key of an element, which stays an index or a
literal (B2 item 6). It is not an index of item 3 other than as a read
scalar key of B38 or B39. It is not a `use`
operand and not an element kind. B36 adds no text form, key rule,
`use` operand class or element kind.

**Premises.**

- **SG.** The client decoder reads the global binding of the
  constructor of each tag, and `Uint8Array` at the lines above. B36
  reads SG of B2 item 3 for the eleven bindings of its kinds, as B35
  reads it for the `Date` of the decoder. So each decoded typed array
  is made by the built-in constructor of its kind. The components read
  none of these bindings, because B36 adds no kind test.
- **IN.** IN of LLP 0160 B1 keeps the intrinsics unmodified. B36 reads
  it for `%TypedArray.prototype%`, whose `length` and `byteLength` are
  the built-in getters, and for the prototypes of the eleven kinds.
  These accessor properties are configurable (clause 18), so the
  language alone does not fix them. An element read reads no
  prototype (fact 1).
- **No own property.** A decoded typed array has no own property other
  than its elements. `TypedArrayCreate` makes none (fact 3). The client
  puts the view in a chunk or gives it to a controller, and defines no
  property on it (lines above). A reference path never goes through a
  binary leaf: its address ends at the field that gets the leaf
  (item 2 of the authored certificate of LLP 0107, Model). So no
  `parentObject[key]` of `WS` has a typed array as its parent. The
  program writes no decoded value (B1 item 3), and no component writes
  a value that it can reach (B2 item 3). With `TS` for the other
  steps, the reads of items 1 and 2 find the getters of
  `%TypedArray.prototype%`.
- **`TS`, stable typed-array storage.** For each decoded typed array,
  from the completion of its row until the sample, no step writes a
  byte of its window, detaches, transfers or resizes its buffer,
  defines, changes or deletes an own property of it, or changes its
  `[[Prototype]]`. For a backed view this is a premise about the
  transport, the host and every holder of the input chunk, of its
  buffer or of another view over that buffer, such as a backed value
  of another row of the same input chunk. SIR of B21
  is the same premise for the time from the receipt of the chunk to the
  completion of the row, and LLP 0097 (Model) states that the transport
  storage is not detached or changed while the result is in use. For a
  copy and for a backed view it is also a premise about the client and
  React, as `WS`, `RW` and `DW` are. This LLP does not search the
  client, the reconciler or the host for such a step. For the program
  and the components it is B1 item 3 and B2 item 3.
- **`LE`, one byte order.** The `[[LittleEndian]]` field of the Agent
  Record of the client is the same in both runs. Both texts of the
  specification fix it in one agent for every read, but the choice is
  implementation-defined (fact 2). So two runs in two agents need this
  premise. LLP 0107 (Boundary contract) states that endianness is
  fixed, and LLP 0097 (Model) states that element values agree on a
  producer and a client with one byte order. B36 needs only the
  premise on the client of the two runs. `LE` is a premise only for
  item 3 on a kind with more than one byte per element.

**`T`.** On the decoded values of the input, the receiver of each read
of items 1–3 is a decoded typed array of one of the eleven kinds, and
the index of item 3 is less than its length. The decoded kind and the
byte count are part of `≈` (B5), so this holds in both runs or in
neither. `T` of B2 item 8 is the check that each typed-array read of
the code has such a receiver and index on the fixed input. A BigInt
that item 3 makes is a value that the host must allocate. The
allocation premise of LLP 0126 B3 covers it, as B2 item 8 reads it.

**Language facts.** The specification gives these facts:

1. **Element reads.** A typed array has its own `[[Get]]`. For a String
   key it applies `CanonicalNumericIndexString`, and when that gives a
   Number it returns `TypedArrayGetElement(t, index)`. It does not
   read the prototype for such a key. The key of `t[i]` is
   `ToPropertyKey(i)`, which is `ToString(i)` for a Number `i`. For a
   nonnegative integer `i` that is a string for which
   `CanonicalNumericIndexString` gives `i` again.
   `TypedArrayGetElement` gives `undefined` when `IsValidIntegerIndex`
   is false: when the buffer is detached, when the index is not an
   integer, is negative or is negative zero, when the view is out of
   bounds of its buffer, or when the index is not less than the
   length. Otherwise it returns `GetValueFromBuffer` of the buffer at
   the byte index `i × e` plus the byte offset, with the element type
   of the kind and no byte-order argument. Every other key, such as
   `length`, goes to `OrdinaryGet`.
2. **Bytes to values.** `GetValueFromBuffer` takes the `e` bytes at
   that index of the data block of the buffer. With no byte-order
   argument it uses the `[[LittleEndian]]` field of the Agent Record
   of the surrounding agent. The choice of this field is
   implementation-defined. The 2025 edition states that once the value
   has been observed it cannot change. The draft states that the value
   cannot change, with no condition. So by either text every read in
   one agent gets the same value. Then `RawBytesToNumeric`
   reverses the bytes when the flag is false. It reads `float32` and
   `float64` as IEEE 754-2019 binary32 and binary64. It returns `NaN`
   for every NaN encoding and otherwise the Number of the value,
   negative zero and the infinities included. It reads an unsigned
   type as an unsigned binary number and a signed type as a two's
   complement number. It returns a BigInt for `bigint64` and
   `biguint64` and a Number for the other types. So the result is a
   function of the element type, the `e` bytes and the flag. For
   `e = 1` the reversal changes nothing.
3. **Construction.** `TypedArrayCreate` makes an object with the
   typed-array internal methods, the internal slots and the given
   prototype, and no own property. The constructor of a kind gets that
   prototype from its own `prototype` property, which is not writable
   and not configurable. Its prototype object has
   `%TypedArray.prototype%` as its `[[Prototype]]`. With a buffer, an
   offset and a length, `InitializeTypedArrayFromArrayBuffer` sets the
   buffer and the offset, sets `[[ArrayLength]]` to that length and
   sets `[[ByteLength]]` to that length times `e`. With a length only,
   `AllocateTypedArray` allocates a new `ArrayBuffer` of that length
   times `e` bytes with no maximum byte length, so the buffer is not
   resizable, and sets `[[ArrayLength]]` and `[[ByteLength]]` in the
   same way. In both cases neither is `auto`.
4. **Length reads.** The getters of `length` and `byteLength` of
   `%TypedArray.prototype%` do `RequireInternalSlot(t,
   [[TypedArrayName]])`, which throws a `TypeError` for a value that is
   not a typed array. They return `+0` when the view is out of bounds:
   when its buffer is detached, or when the end of its window is after
   the end of the buffer. Otherwise, when they are not `auto`, `length`
   returns `[[ArrayLength]]` and `byteLength` returns `[[ByteLength]]`,
   or `0` for a length of `0`.
5. **Changes.** A write to the data block of the buffer changes the
   bytes that fact 2 reads. `DetachArrayBuffer` sets the data block to
   `null` and the byte length to `0`. `transfer` detaches the buffer.
   `resize` changes the byte length of a resizable buffer. So each of
   these changes can change the results of facts 1 and 4. B36 does not
   list the writers. `TS` excludes each change.

The draft states facts 1–5 with renamed variables. Its `byteLength`
getter tests the bounds itself, with the same result. For fact 2 it
states the invariance of `[[LittleEndian]]` with no condition on an
observation, with the same result for the claim.

**Proposed congruence.** Take two completed schedules of one input of `D` under `Π`,
`ΠL` or `ΠN`, and code of `PB` with `T`, SG, `TS`, and `LE` for
item 3 on a kind with more than one byte per element, and `NC` of B40
for a literal index that the language does not fix. The proposed comparison would make each typed-array read SameValue
at corresponding positions in both runs.

*Source explanation.* The proposed transfer uses B6 and B30 to align
read positions, branch tests and traversal steps in both runs. The receivers are decoded typed arrays at the same
authored position, reached by declared reads that B5 makes congruent.
They have the same kind and the same bytes `w` at the completion of
their rows (`≈`). Under SG the client made each with the built-in
constructor of its kind, with `[[ArrayLength]]` equal to `|w| / e`
and `[[ByteLength]]` equal to `|w|`, on a window that holds `w` at
that completion (the client values, fact 3). By `TS` the window keeps
the bytes `w` until the sample, and the buffer is not detached,
transferred or resized, so the view stays in bounds. By the premise on
own properties, `TS` and IN, items 1 and 2 read the built-in getters
of `%TypedArray.prototype%`, which return `|w| / e` and `|w|`
(fact 4). These are the same Numbers in both runs. Item 3: the index
is the same in both runs, because it is a literal or the index of a
traversal at the same step. By `T` it is a nonnegative integer less
than `|w| / e`. By fact 1 the read is `TypedArrayGetElement`, which
reads no prototype. By fact 2 it returns `RawBytesToNumeric` of the
element type of the kind, the `e` bytes of `w` from byte `i × e`, and
the flag `[[LittleEndian]]`. The kind and the bytes are the same in
both runs, and by `LE` so is the flag. For `e = 1` the flag has no
effect. The proposed comparison uses the common Number or BigInt produced by
those bytes. The conversion returns `NaN` for every NaN encoding and
preserves negative zero for the corresponding encoding.

**Readings.** These are the facts that follow, and the facts that B36
does not claim:

- **Results.** The results are read scalars of B30 item 2. The arguments
  of B30 and B34 use only that corresponding read scalars are
  SameValue. The proposed result correspondence would let those
  arguments apply to comparisons under B5, B31, B32 Part 3 or B34,
  Number text under B2 item 7, BigInt text under B33 and lookups under
  B30. A negative zero element becomes
  `+0` in a lookup (B30 fact 2), and `String(n)` gives `'0'` for it.
- **Byte order and authored values.** The claim is about the two runs
  of the client, not about the authored elements. The pinned client
  does not convert the byte order (the client values). LLP 0097
  (Model) gives the authored element on a producer and a client with
  one byte order. B36 does not claim it.
- **NaN encodings.** `≈` compares the bytes, so the two runs have the
  same NaN encoding. The element read gives `NaN` for each encoding,
  so the results do not tell encodings apart.
- **Placement and identity.** The buffer, the offset and the
  identity of the buffer of a typed array depend on the byte partition
  (B21). `t.buffer`, `t.byteOffset`, an identity test and a typed
  array as an operand stay outside, by scope. Two slots of one shared
  binary leaf hold one object in one run (LLP 0097 B1), but B5
  declares no identity test.
- **Backed views and copies.** Under `TS` a backed view and a copy of
  the same row have the same kind, length and bytes. The proposed comparison would give the same results for both forms. B36 does not claim that a
  value is a backed view or a copy.
- **Other reads.** An element write, `set`, `fill`, `subarray`,
  `slice`, `at`, an iteration by `for…of` or spread,
  `BYTES_PER_ELEMENT`, `toString`, `join` and the other methods and
  properties of a typed array are not declared. They need a row of B5.
  A write is also excluded by B2 item 3 and `TS`.
- **`ArrayBuffer`, `DataView` and `Float16Array`.** These are not
  typed arrays of B36. An `ArrayBuffer` has no element. A `DataView`
  reads by methods with an argument for the byte order. LLP 0097 does
  not list `Float16Array`, and the pinned dispatch has no tag for it.
  B36 declares none of their reads. B37 declares the byte lengths of
  an `ArrayBuffer` and a `DataView` and the getters of a `DataView`.
- **B2.** Item 3: SG now also covers the eleven bindings of the client
  decoder. The components read none of them. Item 6 adds the traversal
  over a decoded typed array. Item 8 adds the receiver and index check
  above and the BigInt of item 3. Items 1, 2, 4, 5 and 7 do not
  change.
- **B3, `RJ`, `EX` and B4.** A typed-array read is a step of a render.
  It runs no code of the program, makes no registration, and reads and
  writes no chunk field and no decoded slot. So B3, `RJ` and `EX` do
  not change. B4 does not change, and `TS` gives for the length and
  the elements of a decoded typed array what B4 gives for a slot.
- **B6–B8, B16 and B17.** The derivation of B6 has the typed-array
  reads as declared reads, as branch tests of B5 and as the bound of a
  traversal, whose congruence is the proposed obligation above. The commit argument of B7
  does not read them. The nodes of `ΠL` and `ΠN` read `v` only by
  declared reads. The open B8, B16 and B17 transfer would admit these typed-array reads
  on inputs of `D`.

**Carries.** Each identifies the scope of a proposed transfer:

- **Inputs of `D`.** B8, B16 and B17, for `Π`, `ΠL` and `ΠN`. The standalone roots `SB`
  of B14 and `SX` of B15 are in `D` and are candidates for the proposed B36 transfer.
- **The direct carries.** The yields and returns of `SR`, `SRH`, `SW`,
  `SWH` and `SUH` are strings, values of Rscalar or Rlong, and records
  of such values (B11–B13, LLPs 0143–0145 and 0147–0154). They hold no
  binary leaf, so items 1–3 do not run on them under `T`. The outcomes
  of `SU` and `SJ` can hold typed arrays (LLP 0126 B1, LLP 0156 B1),
  and their `≈` compares each by its kind and bytes (LLP 0126 B1).
  Backed views and copies in those client runs explain the proposed transfer under
  their premises, SG, `TS` and `LE`. For `SJH`, B20 gives B5 for the container through
  `ST-J`,
  and its program state holds the binary chunks of each handle. B20
  compares a binary value of that state as B21 does (program state of
  B20), because the buffer and the offset depend on the byte
  partition. The proposed `SJH` transfer would use the virtual-carry comparison below
  for the container only.
- **The virtual carries.** B21–B29, B31 Part 2 and B32 Part 2 give B5
  for the container with `≈` of the base input `B`, through the slice
  transfers and the client run of the re-split, and L1–L3 for the
  actual run. Their state compares a binary value by its constructor,
  its length and its bytes at the completion of its row (B21). The
  actual run has backed views and copies, and `TS` keeps the length
  and the bytes of each at every read. The client run of the re-split
  has virtual slice views and copies. No code writes, detaches,
  transfers or resizes a slice (B21 and above), and `TS` holds there
  for the client, React, the program and the components. No string of
  a hint model begins with `$` (KH3 of LLP 0156 B13), and a hint row
  is not a binary row, so the hint path makes no typed array and writes
  none. So each typed array of the container has the same kind, length
  and bytes at each read in the actual and the virtual run, and `≈` of
  `B` gives them. The proposed extension concerns `MH`, `MXH`, `MBH`, the
  classes of B24, `MRFH`, `MRLH`, `MRUH`, `MRSH`, `MRKH`, `MRIH` and
  `MRGH`, for the container only, under the premises of those parts,
  SG, `TS` and `LE`. The comparisons, the text of B33 and the lookups with a B36 result would transfer under the proposed
  SameValue relation. B36 does not
  claim that these inputs are in `D`,
  a replay of the erased run, or any host effect of a hint.

**What B36 does not claim.** That an element is the authored element
on a host of another byte order, that two slots of one binary leaf are
one object in the observation, or that a decoded typed array is a
backed view or a copy. No result for `t.buffer`, `t.byteOffset`, an
identity test, an index out of bounds or not an integer other than
the `undefined` of B39, an element write, a method, an iteration protocol or a kind test of a typed
array. No result for an `ArrayBuffer`, a `DataView`, a `Float16Array`
or the bytes of a Blob. B36 adds no wire form, no tree family, no
`use` operand class, no element kind, no text form, no key rule and
no ruling.

**Limits.** Each names its first missing obligation.

- **Kind tests.** A test such as `t instanceof Uint8Array` needs SG for
  that binding in the components and a row of B5. Without it, code
  relies on `T` for the kind of the receiver.
- **Placement and identity.** `t.buffer`, `t.byteOffset` and an
  identity test need an observation of the placement or of the alias
  partition. The families compare only the kind, the length and the
  bytes (LLP 0097 Model).
- **`ArrayBuffer` and `DataView`.** B37 gives the rows for their
  byte lengths and the getters of a `DataView`. Their other reads need
  a row of B5 (B37, limits).
- **Writes and methods.** A write or a method needs a write-site
  inventory in place of `TS`, or a row of B5.
- **Authored elements.** An element equal to the authored element
  needs a producer and a client with one byte order, or a conversion
  that the pinned client does not make.
- **Other positions.** A typed array in a fresh tree needs a family
  that admits it, with its walk, delivery and `≈`.
- **The other limits.** As in the limits of B30–B35.

### B37: Byte lengths and data-view reads

Prose-only. B5 up to B36 declares no read of a decoded `ArrayBuffer`
or `DataView` other than the kind tests of any decoded value. This
section adds three reads to B5: `a.byteLength` of a decoded
`ArrayBuffer`, `v.byteLength` of a decoded `DataView`, and a call of
one of ten native getters of a decoded `DataView` with a Number
literal offset in bounds and a literal or omitted byte order. It explains the
proposed congruence for inputs of `D`, with the premises of B1–B4, SG of
B2 item 3 with the global `DataView` added, IN, and `TS` of B36 for
these two kinds. It does not need `LE`. It states where the earlier
lifts carry the reads. For the language facts it reads the ECMAScript
specification: the 2025 edition and the current draft, which state
these steps with the same results for the reads of B37 (fact 3 names
one difference outside them). B37 adds no input, no wire form and no
tree family. No model result is a premise. No model run checks the
reads.

**The values of the inputs.** A **buffer** of B37 is a decoded value
of the kind `ArrayBuffer`, and a **data view** of B37 is a decoded
value of the kind `DataView`. These are the rows `A` and `V` of the
table of LLP 0097 (Model). LLP 0107 (Boundary contract) admits them as
leaves. So an input of `D` can hold them at the positions of the typed
arrays of B36: in the ordinary part of the base input, and in an
outcome tree of a handle, also as a whole direct binary item. The
fresh trees of LLP 0159 B19 hold none, and the part views of a Blob
are not decoded values (B36).

**The client values.** The dispatch of a binary row selects the step
by the tag of the row
(`Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`).

- For the tag `A`, the client always calls `mergeBuffer`, also when
  the row is in one input chunk, and gives the `buffer` of its result
  to `resolveBuffer`. `mergeBuffer` makes a new `Uint8Array` of `n`
  bytes, where `n` is the byte count of the row, and copies the parts
  of the row into it in order
  (`Source packages/react-client/src/ReactFlightClient.js:5461@f732f2ad70f3`).
  No code keeps that `Uint8Array`. So a decoded buffer is always a
  **copy**: a new `ArrayBuffer` of exactly `n` bytes that the client
  made and filled before the completion of the row. It is not
  resizable and not shared (fact 2). No transport, host or input chunk
  holds it.
- For the tag `V`, the client calls `resolveTypedArray` with the
  constructor `DataView` and the element size 1
  (`Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`).
  Every offset is a multiple of 1, so the step uses the buffer of the
  input chunk when the row is in one input chunk, and otherwise the
  buffer of a copy of `mergeBuffer`. It calls `DataView` with that
  buffer, the offset and the byte length `n`, and it does not convert
  the byte order
  (`Source packages/react-client/src/ReactFlightClient.js:5484@f732f2ad70f3`).
  So a data view is a **backed view** or a **copy** as in B36, with a
  fixed `[[ByteLength]]` of `n` (fact 2).

`resolveBuffer` puts the value in the chunk of the row, or gives it to
the controller of a handle
(`Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`).
The form depends on the byte partition (B21). The client run of the
re-split of B20–B29 makes a buffer as a copy in the same way, and a
data view as a virtual slice view of B36 or a copy. No code writes,
detaches, transfers or resizes a slice (B21, B36).

LLP 0097 (Model) states that an explicit `ArrayBuffer` carries its
whole byte word and a `DataView` its authored window, and that the
comparison needs the own length and all the bytes of an explicit
`ArrayBuffer`. The observation `≈` of B5 compares each binary leaf by
its exact native kind and its ordered bytes (LLP 0107, LLP 0097), and
B21 compares a binary value in the same way at the completion of its
row. So corresponding buffers, and corresponding data views, have the
same kind and the same ordered bytes `w` at the completion of their
rows, with `n = |w|`.

**The admitted reads.** A read of B37 is one of these, in code of
`PB`, on a receiver that the code reaches from its props or from the
result of a `use` position by the declared reads of B5:

1. **Buffer byte length.** `a.byteLength`, on a decoded buffer `a`.
2. **View byte length.** `v.byteLength`, on a decoded data view `v`.
3. **View getter.** `v.g(o)` or `v.g(o, b)` on a decoded data view `v`,
   where:
   - `g` is one of the ten getters `getInt8`, `getUint8`, `getInt16`,
     `getUint16`, `getInt32`, `getUint32`, `getFloat32`, `getFloat64`,
     `getBigInt64` and `getBigUint64`, with the width `k` of its
     element type: 1, 1, 2, 2, 4, 4, 4, 8, 8 and 8. These are the
     getters of the element types of the kinds of LLP 0097;
   - `o` is a Number literal whose value is a nonnegative integer,
     and `o + k ≤ v.byteLength` holds on the fixed input (`T`). Its
     value is fixed by F1 of B40, and otherwise the same under `NC`. A
     Number literal is a numeric literal whose value is a Number. A
     BigInt literal such as `0n` is not one: `ToIndex` calls `ToNumber`,
     which throws a `TypeError` on a BigInt (fact 4);
   - `b` is the literal `true` or `false`. It is omitted for
     `getInt8` and `getUint8`, and present or omitted for the other
     eight getters.

The property is read by its name on the receiver, and the getter is
called directly on `v`. There is no optional access or call, no
computed name, no `call`, `apply` or `bind`, and no getter that the
code keeps in a binding. The offset is not a traversal index, a read
scalar or another expression (B38 admits a read scalar), and the byte
order is not a binding or
another expression (B39 admits a read scalar for the eight getters
with more than one byte). B37 adds no traversal: a buffer and a data view
have no elements that B2 item 6 can traverse.

**Result closure.** The result of each read is a read scalar of B30
item 2. `a.byteLength` and `v.byteLength` give nonnegative integral
Numbers. The six integer getters give integral Numbers, and never
negative zero. `getFloat32` and `getFloat64` give a Number that can be
`NaN`, negative zero or an infinity. `getBigInt64` and `getBigUint64`
give a BigInt. B37 adds these reads to the list of declared reads in
B30 item 2, and their BigInt results to the admitted BigInts of B33.
So a result can go only where B36 lets its results go: a comparison of
B5, B31, B32 Part 3 or B34, the text of B2 item 7 (`String(n)` of a
Number, the forms of B33 for a BigInt), and an argument of a lookup of
B30. A result is not a byte order or an offset of a read of B37, or
an index of B36, other than as a read scalar operand of B38 or B39. It is not the key of an element, not a `use` operand
and not an element kind. B37 adds no text form, key rule, `use` operand class or element
kind.

**Premises.**

- **SG.** The client decoder reads the global binding `DataView` at
  the dispatch line above, and `Uint8Array` in `mergeBuffer`. B37 reads
  SG of B2 item 3 for these two bindings, as B36 reads it for the
  typed-array bindings. The client reads no binding to make a buffer:
  `AllocateTypedArray` makes it from `%ArrayBuffer%` (fact 2). So each
  decoded buffer and data view is made by the built-in steps. The
  components read neither binding, because B37 adds no kind test.
- **IN.** IN of LLP 0160 B1 keeps the intrinsics unmodified. B37 reads
  it for `%ArrayBuffer.prototype%` and its `byteLength` getter, and for
  `%DataView.prototype%`, its `byteLength` getter and the ten getters
  of item 3. The accessors and the methods are configurable, and the
  methods are writable (clause 18), so the language alone does not fix
  them. The client step also reads the `buffer`, `byteOffset` and
  `byteLength` getters, and in `mergeBuffer` the `length` getter of its
  last chunk, and calls the `set` method of `%TypedArray.prototype%`
  on its `Uint8Array` values, under the same IN.
- **No own property.** A decoded buffer or data view has no own
  property. `AllocateArrayBuffer` and the `DataView` constructor make
  none (fact 2). The client puts the value in a chunk or gives it to a
  controller, and defines no property on it (lines above). The other
  steps are as in B36: no reference path goes through a binary leaf,
  the program writes no decoded value (B1 item 3), no component writes
  a value that it can reach (B2 item 3), and `TS` covers the other
  steps. So the reads of items 1–3 find the properties of
  `%ArrayBuffer.prototype%` and `%DataView.prototype%`.
- **`TS` for the two kinds.** B37 reads `TS` of B36 for each decoded
  buffer and data view, with all the bytes of a buffer as its window.
  The holders differ by form:
  - A buffer is always a copy. No input chunk, transport or host holds
    it. So `TS` for a buffer is a premise only about the client and
    React, as `WS`, `RW` and `DW` are, and for the program and the
    components it is B1 item 3 and B2 item 3.
  - A data view that is a copy is the same. A backed data view shares
    the buffer of its input chunk. For it `TS` is also a premise about
    the transport, the host and every holder of that input chunk, of
    its buffer or of another view over that buffer, as for a backed
    view of B36.
  This LLP does not search the client, the reconciler or the host for
  a step that `TS` excludes.
- **No `LE`.** Each read of item 3 gives the byte order to
  `GetViewValue` as an argument, so `GetValueFromBuffer` does not read
  the `[[LittleEndian]]` field of the agent (facts 4 and 5). So the
  claim needs no premise on the byte order of the client.

**`T`.** On the decoded values of the input, the receiver of item 1 is
a decoded buffer, the receiver of items 2 and 3 is a decoded data
view, and the offset of item 3 satisfies `o + k ≤ n`. The decoded kind
and the byte count are part of `≈` (B5), so this holds in both runs or
in neither. `T` of B2 item 8 is the check that each read of B37 in the
code has such a receiver and offset on the fixed input. A BigInt that
item 3 makes is a value that the host must allocate. The allocation
premise of LLP 0126 B3 covers it, as B2 item 8 reads it.

**Language facts.** The specification gives these facts:

1. **Buffer byte length.** The getter of `byteLength` of
   `%ArrayBuffer.prototype%` does `RequireInternalSlot(a,
   [[ArrayBufferData]])`, throws a `TypeError` for a shared buffer,
   returns `+0` for a detached buffer, and otherwise returns
   `[[ArrayBufferByteLength]]`.
2. **Construction.** `AllocateTypedArray` with a length calls
   `AllocateTypedArrayBuffer`, which calls `AllocateArrayBuffer` with
   `%ArrayBuffer%`, the byte length and no maximum byte length. That
   makes an ordinary object with the prototype
   `%ArrayBuffer.prototype%`, no own property, a new data block of that
   byte length and `[[ArrayBufferByteLength]]` set to it, and no
   `[[ArrayBufferMaxByteLength]]`, so the buffer is not resizable. It
   is not a shared buffer. The `DataView` constructor with a buffer, an
   offset and a byte length throws a `RangeError` when the window is
   not in the buffer. Otherwise it makes an ordinary object with the
   prototype of the constructor and no own property. For the built-in
   `DataView` that prototype is `%DataView.prototype%`, from its own
   `prototype` property, which is not writable and not configurable.
   It sets `[[ViewedArrayBuffer]]` and `[[ByteOffset]]`, and sets
   `[[ByteLength]]` to the byte length, which is not `auto`.
3. **View byte length.** The getter of `byteLength` of
   `%DataView.prototype%` does `RequireInternalSlot(v, [[DataView]])`.
   When the view is out of bounds, which includes a detached buffer,
   the 2025 edition throws a `TypeError` and the draft returns `+0`.
   Otherwise both return `GetViewByteLength`, which is `[[ByteLength]]`
   when it is not `auto`.
4. **View getters.** Each of the ten getters returns
   `GetViewValue(v, o, b', type)`. `getInt8` and `getUint8` pass
   `true` for `b'`. `getInt16`, `getUint16`, `getInt32`, `getUint32`,
   `getFloat32` and `getFloat64` pass `false` when the argument is not
   present. `getBigInt64` and `getBigUint64` pass the argument, which
   is `undefined` when it is not present. `GetViewValue` does
   `RequireInternalSlot(v, [[DataView]])`, sets the index to
   `ToIndex(o)` and the flag to `ToBoolean(b')`, throws a `TypeError`
   when the view is out of bounds and a `RangeError` when the index
   plus the width of the type is more than the byte length of the
   view, and otherwise returns `GetValueFromBuffer` of the buffer at
   the index plus `[[ByteOffset]]`, with the type and the flag.
   `ToIndex` calls `ToIntegerOrInfinity`, which calls `ToNumber`, and
   `ToNumber` throws a `TypeError` on a BigInt. For a Number `o` that
   is a nonnegative integer in bounds, `ToIndex(o)` is `o`.
   `ToBoolean` of `true` and `false` is the same Boolean, and of
   `undefined` is `false`.
5. **Bytes to values.** `GetValueFromBuffer` takes the `k` bytes at
   that index. It reads the `[[LittleEndian]]` field of the agent only
   when it gets no flag, and the getters always give one. Then
   `RawBytesToNumeric` acts as in B36 fact 2: it reverses the bytes
   when the flag is `false`, returns `NaN` for every NaN encoding,
   keeps negative zero and the infinities, returns the Number of an
   integer for the six integer types and a BigInt for `bigint64` and
   `biguint64`. So the result is a function of the type, the `k` bytes
   and the flag.
6. **Changes.** As in B36 fact 5, a write to the data block, a detach,
   `transfer` or `resize` can change the results of facts 1, 3 and 4.
   The setters of `%DataView.prototype%` write the data block. B37
   does not list the writers. `TS` excludes each change.

The draft states facts 1, 2, 4 and 5 with renamed variables and the
same steps. Fact 3 has the one difference above, for a view out of
bounds, which `TS` excludes.

**Proposed congruence.** Take two completed schedules of one input of `D` under `Π`,
`ΠL` or `ΠN`, and code of `PB` with `T`, SG, IN and `TS` for the two
kinds, and `NC` of B40 for a literal offset that the language does not
fix. The open obligation compares each read of B37 by SameValue at
corresponding positions.

*Source explanation.* The proposed transfer uses B6 and B30 to align
read positions, branch tests and traversal steps. The receivers are decoded values at the same authored
position, reached by declared reads that B5 makes congruent. They have
the same kind and the same bytes `w` at the completion of their rows
(`≈`). Under SG the client made each with the built-in steps (the
client values, fact 2): a buffer of exactly `|w|` bytes that hold `w`,
or a data view with `[[ByteLength]]` equal to `|w|` on a window that
holds `w`. By `TS` the bytes stay `w` until the sample, and the buffer
is not detached, transferred or resized, so a data view stays in
bounds. By the premise on own properties, `TS` and IN, the reads find
the built-in getters and methods. Item 1 gives `|w|` by fact 1, and
item 2 gives `|w|` by fact 3, in both runs. Item 3: the getter, the
offset `o` and the byte order are fixed code, so they are the same in
both runs. By `T`, `o + k ≤ |w|`. By facts 4 and 5 the result is
`RawBytesToNumeric` of the type of the getter, the `k` bytes of `w`
from byte `o`, and the flag of the code. These are the same in both
runs in the proposed comparison. The conversion produces `NaN` for
every NaN encoding and preserves negative zero for the corresponding
encoding. This is the basis for the proposed SameValue result.

**Readings.** These are the facts that follow, and the facts that B37
does not claim:

- **Results.** As for B36: the arguments in B30, B33 and B34 use only that
  corresponding read scalars are SameValue. Their application to
  comparisons, text and lookups needs the proposed B37 correspondence. A negative zero
  result becomes `+0` in a lookup (B30 fact 2), and `String(n)` gives
  `'0'` for it.
- **Byte order.** The flag of a getter is fixed code, so the result
  does not depend on the `[[LittleEndian]]` field of either run. B37
  does not claim that a result is the value that the producer meant.
- **Copies and backed views.** A buffer is always a copy. A data view
  is a backed view or a copy, and under `TS` both forms have the same
  bytes and byte length. This motivates the proposed comparison. B37 does
  not claim that a data view is one form or the other.
- **Placement and identity.** `a.slice`, `v.buffer`, `v.byteOffset`, an
  identity test and a buffer or a data view as an operand stay outside,
  by scope. The buffer and the offset of a data view depend on the byte
  partition (B21).
- **Other reads.** The setters, `getFloat16`, `a.resizable`,
  `a.maxByteLength`, `a.detached`, `a.resize`, `a.transfer`,
  `a.transferToFixedLength`, `ArrayBuffer.isView`, a kind test of a
  buffer or a data view, and a getter with an offset that is neither a
  Number literal nor a read scalar of B38, or with a byte order that
  is neither a literal nor a read scalar of B39, are not declared. They need a row of B5. B37
  does not admit `getFloat16`: LLP 0097 lists no kind with its element
  type, and B37 does not show that the host of the pinned profile has
  it.
- **B2.** Item 3: SG now also covers `DataView` of the client
  decoder. The components read neither of the bindings of B37. Item 8
  adds the receiver and offset check above and the BigInt results of
  item 3. Items 1, 2 and 4–7 do not change.
- **B3, `RJ`, `EX` and B4.** A read of B37 is a step of a render. It
  runs no code of the program, makes no registration, and reads and
  writes no chunk field and no decoded slot. So B3, `RJ` and `EX` do
  not change. B4 does not change, and `TS` gives for the byte length
  and the bytes of a buffer and a data view what B4 gives for a slot.
- **B6–B8, B16 and B17.** The derivation of B6 has the reads of B37 as
  declared reads and as branch tests of B5, whose congruence is the proposed obligation above. The commit argument of B7 does not read them. The nodes of
  `ΠL` and `ΠN` read `v` only by declared reads. So B8, B16 and B17
  are proposed for inputs of `D` using the reads of B37.

**Carries.** Each identifies the scope of a proposed transfer:

- **Inputs of `D`.** B8, B16 and B17, for `Π`, `ΠL` and `ΠN`. The
  standalone roots `SB` of B14 and `SX` of B15 are in `D`, and are candidates for the
  proposed B37 transfer.
- **The direct carries.** The yields and returns of `SR`, `SRH`, `SW`,
  `SWH` and `SUH` hold no binary leaf (B36), so items 1–3 do not run on
  them under `T`. The outcomes of `SU` and `SJ` can hold buffers and
  data views (LLP 0126 B1, LLP 0156 B1), and their `≈` compares each by
  its kind and bytes (LLP 0126 B1). Their runs are runs of the client
  with copies and backed views, which motivates the proposed transfer under their
  premises, SG, IN and `TS`. For `SJH`, B20 compares a
  binary value of its program state as B21 does (program state of
  B20), and the proposed transfer uses the virtual-carry comparison below, for the
  container only.
- **The virtual carries.** As in B36: B21–B29, B31 Part 2 and B32
  Part 2 compare a binary value by its constructor, its length and its
  bytes at the completion of its row. The actual run has copies and
  backed views, and `TS` keeps the bytes and the byte length of each
  at every read. The client run of the re-split has copies and virtual
  slice views, and no code writes, detaches, transfers or resizes a
  slice. The hint path makes and writes no binary value (B36). The proposed transfer
  concerns `MH`, `MXH`, `MBH`, the classes of B24, `MRFH`,
  `MRLH`, `MRUH`, `MRSH`, `MRKH`, `MRIH` and `MRGH`, for the container
  only, under the premises of those parts, SG, IN and `TS`. The
  comparisons, the text of B33 and the lookups with a result of B37 would transfer under the proposed
  SameValue relation. B37 does not claim that these inputs are
  in `D`, a replay of the erased run, or any host effect of a hint.

**What B37 does not claim.** That a result is the value that the
producer meant, or that a data view is a backed view or a copy. No
result for `buffer`, `byteOffset`, `slice`, identity, a setter,
`getFloat16`, a resize or transfer read, a kind test, an offset that
is not a Number literal or a read scalar of B38, a BigInt offset, an
offset out of bounds or a byte order that is neither a literal nor a
read scalar of B39. B37 adds no wire form, no tree family, no `use` operand
class, no element kind, no text form, no key rule and no ruling.

**Limits.** Each names its first missing obligation.

- **Placement and identity.** `v.buffer`, `v.byteOffset`, `a.slice`
  and an identity test need an observation of the placement or of the
  alias partition (LLP 0097 Model).
- **Setters and changes.** A setter, a resize or a transfer needs a
  write-site inventory in place of `TS`, or a row of B5.
- **Other getters.** `getFloat16` needs a kind of LLP 0097 with its
  element type and the method in the host of the pinned profile.
- **Dynamic operands.** B38 gives the row for an offset that is a
  read scalar, and B39 for a byte order that is a read scalar. Another
  offset or byte order needs a row of B5 that fixes the operand by declared reads, and `T`
  for its bound.
- **Kind tests.** A test such as `x instanceof DataView` needs SG for
  that binding in the components and a row of B5.
- **Other positions.** A buffer or a data view in a fresh tree needs a
  family that admits it, with its walk, delivery and `≈`.
- **The other limits.** As in the limits of B30–B36.

### B38: Read-scalar keys of typed arrays and offsets of data views

Prose-only. B36 item 3 reads an element `t[i]` only with a traversal
index or a literal, and B37 item 3 calls a getter of a data view only
with a Number literal offset. This section widens these two reads to
an operand that is a read scalar of B30 item 2. It scopes each
operator separately: the key of an element read goes through
`ToPropertyKey` and the typed-array `[[Get]]`, and the offset of a
getter goes through `ToIndex`. The source explanation proposes their congruence for inputs of `D`, with the premises of B36 for an element read and of B37
for a getter, and states where the earlier lifts carry them. For the
language facts it reads the ECMAScript specification: the 2025
edition and the current draft, which state these steps with the same
results. B38 adds no input, no wire form, no tree family and no
premise. No model result is a premise. No model run checks the reads.

**The admitted reads.** A read of B38 is one of these, in code of
`PB`, on a receiver that the code reaches as in B36 and B37:

1. **Element with a read-scalar key.** `t[x]` on a decoded typed array
   `t` of B36, where `x` is a read scalar of B30 item 2, and on the
   fixed input (`T`): the key `s = ToPropertyKey(x)` is a String for
   which `CanonicalNumericIndexString(s)` is a Number `m`, and `m` is
   a valid integer index of `t`. That is, `m` is an integral Number,
   it is not negative zero, and `0 ≤ m < t.length`.
2. **Getter with a read-scalar offset.** `v.g(x)` or `v.g(x, b)` on a
   decoded data view `v` of B37, with the getter `g`, its width `k` and
   the byte order `b` of B37 item 3, where `x` is a read scalar of B30
   item 2 that is not a BigInt, and on the fixed input (`T`):
   `ToIntegerOrInfinity(x)` is an integer `j` with `0 ≤ j` and
   `j + k ≤ v.byteLength`.

The property and the getter are read as in B36 and B37: by name or by
the key on the receiver, with no optional access or call, no computed
getter name, no `call`, `apply` or `bind`, and no getter that the code
keeps in a binding. The byte order stays the literal `true` or
`false`, or omitted, as in B37. The operand `x` is a read scalar only.
It is not a traversal index in item 2, and it is not text, the result
of a kind test, a comparison, a `has` or another operation, an object
or a symbol. A read scalar can be the result of a read of B35–B38.
The literal forms of B36 item 3 and B37 item 3 do not change.

**The scalars by operator.** These are the read scalars for which `T`
holds. They follow from facts 1–4 below. Each operator is stated
separately, because the two conversions differ.

- **Item 1, the key.**
  - A Number `x`: `s` is `Number::toString(x, 10)`. `T` holds exactly
    when `x` is an integer with `0 ≤ x < t.length`, or `x` is negative
    zero and `t.length > 0`. Negative zero gives `"0"`, so it reads the
    element at index 0, and on an empty typed array index 0 is not
    valid. `NaN` gives `"NaN"`, an infinity `"Infinity"` and a
    fraction such as `1.5` gives `"1.5"`. Their Numbers are not
    integral, and a negative integer gives a negative Number, so `T`
    fails. B39 states when such a key is canonical.
  - A BigInt `x`: `s` is `BigInt::toString(x, 10)`. `T` holds exactly
    when `0 ≤ x < t.length`. `ToPropertyKey` does not throw on a
    BigInt, and no BigInt is a negative zero. A BigInt in bounds is
    less than `2^53`, so its key is canonical with the Number of `x`
    (B39 fact 5). A negative BigInt gives `"-"` and its digits. Its key,
    and the key of a BigInt not less than `t.length`, can be canonical
    or not by the round trip of fact 2, and the size of `x` alone does
    not decide it (B39). In both cases `T` fails.
  - A String `x`: `s` is `x`. `T` holds exactly when `x` is
    `ToString(m)` for an integer `m` with `0 ≤ m < t.length`: the
    decimal digits of `m` with no sign, no leading zero, no point, no
    exponent and no white space. `"01"`, `"+1"`, `"1.0"`, `" 1"`,
    `"1e0"` and `"0x1"` are not canonical, so the `[[Get]]` reads the
    prototype chain, and `T` fails. `"-0"`, `"NaN"`, `"1.5"` and
    `"Infinity"` are canonical but not valid indices, so `T` fails.
  - `undefined`, `null`, `true` and `false`: `s` is `"undefined"`,
    `"null"`, `"true"` or `"false"`. None of these is canonical, so
    the `[[Get]]` reads the prototype chain, and `T` fails.
- **Item 2, the offset.** `j` is `ToIntegerOrInfinity(ToNumber(x))`.
  - A Number `x`: `NaN`, `+0` and negative zero give 0. A finite `x`
    gives its truncation toward zero, so `1.7` gives 1, and a fraction
    between −1 and 1 gives 0. An infinity gives an infinity, so `T`
    fails. A value of −1 or less gives a negative `j`, so `T` fails.
  - A String `x`: `StringToNumber(x)` and then as for a Number. For a
    decimal value with more than 20 significant digits `RoundMVResult`
    has a choice, so `j` is fixed by F4 of B40, and otherwise the same
    under `NC`. The empty string and white space give 0, `" 2 "`
    gives 2, `"0x10"`
    gives 16 and `"1e1"` gives 10. A string that is not a
    `StringNumericLiteral` gives `NaN` and so 0.
  - `undefined` gives `NaN` and so 0. `null` and `false` give 0, and
    `true` gives 1.
  - A BigInt `x`: `ToNumber` throws a `TypeError`. So item 2 excludes
    a BigInt, by its form and by `T`. For the same reason the offset
    literal of B37 item 3 is a Number literal and not a BigInt
    literal.

So for item 2 `T` admits `NaN`, negative zero, fractions, `undefined`,
`null`, booleans and strings when the value `j` that they give is in
bounds. For item 1 `T` admits negative zero on a typed array that is
not empty, a BigInt in bounds and a canonical string with a valid
index, and no other value that is not a valid index Number.

**Premises.** Item 1 reads the premises of B36 for an element read:
SG, IN, the premise on own properties, `TS`, and `LE` for a kind with
more than one byte per element. Item 2 reads the premises of B37: SG,
IN, the premise on own properties and `TS`, with no `LE`. B38 adds no
premise. The conversions of facts 1–4 read no global binding, so SG
gets no binding. They read no property and call no function of the
program, because each operand is a primitive. B38 coerces no object.

**`T`.** On the decoded values of the input, the receiver of item 1
is a decoded typed array of B36, the receiver of item 2 is a decoded
data view of B37, and the operand has a kind for which the condition
of its item holds. The decoded kind and the byte count are part of
`≈` (B5), and corresponding read scalars are SameValue (B30, B34). So
`T` holds in both runs or in neither. `T` of B2 item 8 is the check
that each read of B38 in the code has such a receiver and operand on
the fixed input. `ToPropertyKey` of a Number or a BigInt makes a
string that the host must allocate. The allocation premise of
LLP 0126 B3 covers it, as B2 item 8 reads it.

**Language facts.** The specification gives these facts:

1. **The key.** For `t[x]`, the property access evaluates `t` and
   then `x` with `GetValue`, and gives a reference whose name is the
   value of `x` (`EvaluatePropertyAccessWithExpressionKey`). `GetValue`
   of that reference applies `ToObject` to `t`, which returns `t`, and
   `ToPropertyKey` to the name, and then calls `t.[[Get]]`.
   `ToPropertyKey` calls `ToPrimitive(x, string)`, which returns a
   value that is not an object unchanged with no property read, and
   then `ToString`. `ToString` returns a String unchanged, gives
   `"undefined"`, `"null"`, `"true"` and `"false"` for those values,
   `Number::toString(x, 10)` for a Number and
   `BigInt::toString(x, 10)` for a BigInt. It throws only for a
   Symbol.
2. **The canonical index.** The typed-array `[[Get]]` calls
   `CanonicalNumericIndexString(s)` for a String key `s`. That returns
   negative zero for `"-0"`. Otherwise it sets `n` to `ToNumber(s)`
   and returns `n` when `ToString(n)` is `s`, and `undefined` when it
   is not. For a Number the `[[Get]]` returns
   `TypedArrayGetElement(t, n)`, which reads no prototype and returns
   `undefined` when `IsValidIntegerIndex` is false (B36 fact 1). For
   `undefined` the `[[Get]]` calls `OrdinaryGet`, which reads the
   prototype chain. `T` excludes both cases that do not read an
   element.
3. **Number and BigInt text.** `Number::toString(x, 10)` gives
   `"NaN"` for `NaN`, `"0"` for both zeros, `"-"` and the text of `−x`
   for a negative `x`, and `"Infinity"` for `+∞`. Otherwise it gives
   the digits of an `s` with the fewest digits `k` and a position `n`
   for which `𝔽(s × 10^(n − k))` is `x`: the value `s × 10^(n − k)`
   rounds to `x`, and it is not always `x` (B40 fact 5). For an
   integer `x` with `0 ≤ x < 2^53`
   this is the decimal digits of `x` with no leading zero. B39 fact 5
   corrects an earlier bound of `10^21`, which is too large. So the
   string fixes `x`, except the sign of a zero. `BigInt::toString(x,
   10)` gives `"-"` and the digits of `−x` for a negative `x`, and
   otherwise the decimal digits of `x` with no leading zero.
4. **The offset.** The arguments of a call are evaluated by `GetValue`
   with no conversion (`ArgumentListEvaluation`). Each getter calls
   `GetViewValue(v, x, b', type)` (B37 fact 4). Its first step after
   `RequireInternalSlot` sets the index to `ToIndex(x)`. `ToIndex`
   returns `ToIntegerOrInfinity(x)` when it is in the interval from 0
   to `2^53 − 1`, and otherwise throws a `RangeError`.
   `ToIntegerOrInfinity` calls `ToNumber(x)`. It returns 0 for `NaN`,
   `+0` and negative zero, an infinity for an infinity, and otherwise
   the truncation toward zero. `ToNumber` returns a Number unchanged,
   throws a `TypeError` for a Symbol or a BigInt, and gives `NaN` for
   `undefined`, `+0` for `null` and `false`, 1 for `true` and
   `StringToNumber(x)` for a String. `StringToNumber` parses the
   string with the grammar `StringNumericLiteral`, and gives `NaN`
   when the parse fails. Then `GetViewValue` throws a `RangeError`
   when the index plus the width is more than the byte length of the
   view (B37 fact 4).

None of these steps reads a property of an object or calls a function
of the program on a primitive operand. The draft states facts 1–4
with renamed variables and the same steps.

**Proposed congruence.** Take two completed schedules of one input of `D` under `Π`,
`ΠL` or `ΠN`, and code of `PB` with `T`, SG, IN, `TS`, and `LE` for
item 1 on a kind with more than one byte per element, and `NC` of B40
for a String offset of item 2 that the language does not fix. The proposed comparison would give SameValue results for B38 reads at
corresponding positions.

*Proposed induction.* The argument uses well-founded induction of the claim of B30,
with the
reads of B38 as declared reads. The operand of a read is evaluated
before the read. The proposed transfer uses B6 and that induction to align read
positions, branch tests and traversal steps. The receivers are as in the arguments in B36 and B37:
the same kind, length and bytes until the sample, and the built-in
getters. The operand `x` is a read scalar, so corresponding operands
are SameValue (B5, and the claims of B30 and B35–B38 for an earlier
read), and by fact 6 of B30 they are the same value of the language.
Item 1: by facts 1 and 3 the key `s` is a function of `x`, with no
choice (B40), so it is
the same String in both runs. By fact 2 the index `m` is a function
of `s`, so it is the same Number. By `T` it is a valid integer index,
so the `[[Get]]` returns `TypedArrayGetElement(t, m)`. That is the
element-read case of B36 at index `m`, the basis for the proposed
SameValue result. Item 2: by fact 4 the index `j` is a function of `x`, with
no choice or under `NC` (B40), so it
is the same integer in both runs, and by `T` no step throws. Then the
getter returns `GetValueFromBuffer` at `j` plus the offset of the
view, with the flag of the code. That is the argument in B37 with `j` in
place of the literal offset. The proposed result comparison relies
on that transfer.

**Readings.** These are the facts that follow, and the facts that B38
does not claim:

- **Results.** The result of item 1 is a result of a typed-array read
  of B36 item 3, and the result of item 2 is a result of a read of B37
  item 3. So each is a read scalar of B30 item 2, and a BigInt result
  is an admitted BigInt of B33. It can go where B36 and B37 let their
  results go, and it can be the operand of another read of B38.
- **Signed zero.** A negative zero key reads the element at index 0
  of a typed array that is not empty, because `ToString` gives `"0"`
  for it. B38 does not admit the string `"-0"`. B39 gives `undefined`
  for it, and for negative zero on an empty typed array. A negative
  zero offset gives 0. The proposed result comparison would preserve
  these cases. B38 does not
  claim that a read tells negative zero from `+0`.
- **Values that are not indices.** For item 1, `T` excludes `NaN`,
  fractions, infinities, negative values, `undefined`, `null`,
  booleans and strings that are not canonical. A key of these that
  passes the gate of B39 item 2 (a fixed key with no premise, every
  key under `NC` of B40) and is canonical gives `undefined` with no
  prototype read, which B39 declares. A key that is not canonical
  reads the prototype chain, which no row declares. A key that is not
  fixed is outside without `NC`, and B38 does not claim whether its
  read gives an element, `undefined` or a read of the prototype
  chain. For item 2, `T`
  admits each value that `ToIndex` takes in bounds with no throw. Its
  string conversion is `StringToNumber`, which reads no locale and has
  the choice of `RoundMVResult` that B40 states.
- **BigInts.** Item 1 admits a BigInt key in bounds. Item 2 excludes
  a BigInt offset. A BigInt literal of B36 item 3, such as `0n`, gives
  the key of the decimal text of its value by facts 1 and 3, so it
  reads the element at that index, and the literal form of B36 stays
  sound.
- **No generic reads.** Under `T`, item 1 never reaches `OrdinaryGet`,
  so it reads no prototype and no own property other than an element.
  Item 2 reads only the getter of B37.
- **Placement and identity.** `t.buffer`, `t.byteOffset`, `v.buffer`,
  `v.byteOffset`, identity and an object operand stay outside, as in
  B36 and B37. No operand of B38 comes from them, because they are not
  declared reads.
- **B2.** Item 3: B38 reads no binding. Item 6: the key of each element
  that a traversal produces is still an index or a literal. Item 8
  adds the receiver and operand check above and the string of a key.
  Items 1, 2, 4, 5 and 7 do not change.
- **B3, `RJ`, `EX` and B4.** A read of B38 is a step of a render. It
  runs no code of the program, makes no registration, and reads and
  writes no chunk field and no decoded slot. So B3, `RJ`, `EX` and B4
  do not change.
- **B6–B8, B16 and B17.** The derivation of B6 has the reads of B38 as
  declared reads and as branch tests of B5, whose congruence is the proposed obligation above. The commit argument of B7 does not read them. The nodes of
  `ΠL` and `ΠN` read `v` only by declared reads. So B8, B16 and B17
  are proposed for inputs of `D` using the reads of B38.

**Carries.** Each identifies the scope of a proposed transfer. Item 1 has
the extent of B36, and item 2 the extent of B37:

- **Inputs of `D`.** B8, B16 and B17, for `Π`, `ΠL` and `ΠN`. The
  standalone roots `SB` of B14 and `SX` of B15 are in `D`, and are candidates for the
  proposed B38 transfer.
- **The direct carries.** The yields and returns of `SR`, `SRH`, `SW`,
  `SWH` and `SUH` hold no binary leaf (B36), so the reads do not run
  on them under `T`. For `SU` and `SJ` the receivers are as in the
  carries of B36 and B37. The operand is a read scalar, which the
  scalar row of B5 gives as SameValue for each lift that reads B5, as
  in B34. That motivates the proposed transfer under their premises,
  SG, IN, `TS`, and `LE` for item 1. For `SJH` the proposed transfer uses the
  virtual-carry comparison below, for the container only.
- **The virtual carries.** B21–B29, B31 Part 2 and B32 Part 2 give B5
  for the container. The actual run has backed views and copies, and
  the client run of the re-split has virtual slice views and copies.
  As in the carries of B36 and B37, each receiver of the container has
  the same kind, length and bytes at each read in both runs. The
  operand is a read scalar, which those parts give as SameValue for
  the container, as in B34. The key, the index and the offset are
  functions of the operand (facts 1–4), and `T` compares them with the
  same length or byte length. The proposed extension concerns `MH`, `MXH`,
  `MBH`, the classes of B24, `MRFH`, `MRLH`, `MRUH`, `MRSH`, `MRKH`,
  `MRIH` and `MRGH`, for the container only, under the premises of
  those parts, SG, IN, `TS`, and `LE` for item 1. B38 does not claim
  that these inputs are in `D`, a replay of the erased run, or any
  host effect of a hint.

**What B38 does not claim.** No result for a key or an offset that
fails `T` (B39 gives the `undefined` of a canonical key that passes
the gate of its item 2 and misses), for a BigInt offset, for a byte
order that is not a literal (B39 admits a read scalar), or for an
operand that is not a read scalar: a traversal index in item 2, text,
the result of arithmetic, of a kind test, a
comparison, a `has` or another operation, an object or a symbol. No
result for a computed getter name, `buffer`, `byteOffset`, identity,
a write, a setter or the coercion of an object. B38 adds no wire form,
no tree family, no `use` operand class, no element kind, no text form,
no key rule, no premise and no ruling.

**Limits.** Each names its first missing obligation.

- **Other operands.** A key or an offset that is text, the result of
  arithmetic or of another operation, or a traversal index in item 2,
  needs a row of B5 for that form.
- **Reads that are not elements.** B39 declares the `undefined`
  result of a canonical key that passes its gate and is not a valid
  index. A key that is not canonical, or not fixed without `NC`, needs
  the limits of B39.
- **Byte order.** B39 admits a read scalar byte order for the eight
  getters with more than one byte. Another byte order needs a row of
  B5 that fixes it by declared reads.
- **The other limits.** As in the limits of B36 and B37.

### B39: Read-scalar byte orders of data views, and canonical keys that miss

Prose-only. B37 item 3 and B38 item 2 call a getter of a data view
only with a literal or omitted byte order. B36 item 3 and B38 item 1
read an element of a typed array only with a key that is a valid
integer index. This section adds two reads to B5. Item 1 lets the
byte order of the eight getters with more than one byte be a read
scalar of B30 item 2, which the getter converts with `ToBoolean`.
Item 2 declares the `undefined` result of an element read whose key
is a canonical numeric string that is not a valid integer index. B39
describes the proposed congruence for every input of `D`, with the premises of
B37 for item 1 and of B36 for item 2, and states where the earlier
lifts carry them. It also corrects item 1 and fact 3 of B38. For the
language facts it reads the ECMAScript specification: the 2025
edition and the current draft, which state these steps with the same
results. B39 adds no input, no wire form, no tree family and no
premise. No model result is a premise. No model run checks the reads.

**The admitted reads.** A read of B39 is one of these, in code of
`PB`, on a receiver that the code reaches as in B36 and B37:

1. **Getter with a read-scalar byte order.** `v.g(o, y)` on a decoded
   data view `v` of B37, where:
   - `g` is one of the eight getters `getInt16`, `getUint16`,
     `getInt32`, `getUint32`, `getFloat32`, `getFloat64`,
     `getBigInt64` and `getBigUint64`, with its width `k` of B37
     item 3. `getInt8` and `getUint8` take no byte order (fact 1), so
     item 1 does not admit them, and B37 item 3 still omits the byte
     order for them;
   - the offset `o` is a Number literal of B37 item 3 or a read scalar
     of B38 item 2, with the `T` of that item: `ToIndex(o)` does not
     throw, and `ToIndex(o) + k ≤ v.byteLength`;
   - the byte order `y` is a read scalar of B30 item 2: `undefined`,
     `null`, a boolean, a Number, a BigInt or a string. `ToBoolean`
     does not throw on these values (fact 2), so `T` adds no condition
     on `y`.
2. **Element read with a canonical key that misses.** `t[x]` on a
   decoded typed array `t` of B36, where `x` is a read scalar of B30
   item 2 or a numeric literal whose value is a nonnegative integer,
   as in B36 item 3, and on the fixed input (`T`):
   - the key `s = ToPropertyKey(x)` passes the **gate**. With no
     premise, the gate is that the key is **fixed**: the language fixes
     each text and Number that the read computes from `x` (facts 4
     and 5). F5 of B40 states the exact condition: `ToPropertyKey(x)`
     and `CanonicalNumericIndexString(s)` are both fixed. These conditions
     are sufficient: `x` has one text when it is a Number, `s` is not
     the text of a decimal value with more than 20 significant digits,
     and `ToNumber(s)` has one text when `s` is not `"-0"`. A Number
     has **one text** when `Number::toString` allows only one result
     for it: `NaN`, the zeros, the infinities, and each finite Number
     for which step 5 allows one digit string, such as each integer
     `y` with `|y| < 2^53` (fact 5). Under `NC` of B40 every key
     passes the gate, and the next two conditions are checked on the
     client;
   - `CanonicalNumericIndexString(s)` is a Number `m`, so the key is
     **canonical**;
   - `m` is not a valid integer index of `t`: `m` is not an integral
     Number, or `m` is negative zero, or `m < 0`, or `m ≥ t.length`.

   The result is `undefined`.

The property and the getter are read as in B36–B38: by name or by the
key on the receiver, with no optional access or call, no computed
getter name, no `call`, `apply` or `bind`, and no getter that the code
keeps in a binding. The operands are read scalars, or the literals of
B36 item 3 and B37 item 3. They are not text, the result of
arithmetic, of a kind test, a comparison, a `has` or another
operation, an object or a symbol. A read scalar can be the result of
a read of B35–B39. With B38 item 1, an element read `t[x]` with a
read scalar key is admitted exactly when its key passes the gate and
is canonical: B38 item 1 gives the element when `m` is a valid integer
index, and item 2 gives `undefined` when it is not. Every key of
B38 item 1 is fixed (B40). So with no premise a read scalar key is
admitted exactly when it is fixed and canonical, and under `NC`
exactly when it is canonical.

**The byte orders.** `ToBoolean(y)` is `false` for `undefined`,
`null`, `false`, `+0`, negative zero, `NaN`, `0n` and the empty
string, and `true` for every other read scalar (fact 2). So `"0"`,
`"false"` and `-1` give `true`. The getter reads the bytes in big-endian
order when the flag is `false` and in little-endian order when it is
`true` (B37 fact 5).

**The keys by kind for item 2.** These follow from facts 3–5 below
and from B38 facts 1–3.

- A Number `x`: `s` is `Number::toString(x, 10)`. Steps 1–4 give
  `"NaN"`, `"0"` for both zeros, `"Infinity"` and `"-"` with the text
  of `−x`, with one text each. For a finite `x` that is not zero, step
  5 picks digits `d` and a position, and the specification notes that
  the last digit is not always unique. For an integer `x` with
  `|x| < 2^53` it is unique: the text is the decimal digits of `x`
  (fact 5). When `s` is fixed, `ToNumber(s)` is `x`, or `+0` for
  negative zero, and its one text is `s`, so the key is canonical and
  `m` is that Number. So
  item 2 holds for `NaN`, the infinities, a fraction, a negative
  value and an integer `x ≥ t.length` whose key is fixed. Negative
  zero gives `"0"` and `m = +0`, so it misses only on an empty typed
  array.
- A BigInt `x`: `s` is `BigInt::toString(x, 10)`, the decimal digits
  of `x` with `"-"` for a negative `x`, with one text. The key is
  canonical exactly when `ToString(ToNumber(s))` is `s`. When it is,
  the text of `m` is the digits of `x`, so `m` has the mathematical
  value of `x`, and it misses exactly when `x < 0` or `x ≥ t.length`.
  The size of `x` alone does not decide this. `10n ** 20n` gives
  `"100000000000000000000"`, which has one significant digit.
  `ToNumber` gives `1e20` exactly, whose one text is the same string,
  so the key is fixed and canonical, and item 2 gives `undefined`.
  `-(2n ** 64n)` gives `"-18446744073709551616"`, with 20 significant
  digits. `ToNumber` gives `−2^64` exactly. Each text that step 5
  allows for it has 17 significant digits, such as
  `"-18446744073709552000"`, so the key is not canonical in any host.
  Then the `[[Get]]` calls `OrdinaryGet`, and `T` of B38 and of B39
  fails. `T` of B2 item 8 checks the rule for each value on the fixed
  input.
- A String `x`: `s` is `x`, with one text. `"-0"` gives negative zero
  (fact 3), which is never a valid integer index, so it misses also on
  a typed array that is not empty. `"NaN"`, `"Infinity"`,
  `"-Infinity"`, `"1.5"`, `"-1"` and `"1e+21"` are fixed and canonical
  and miss. So is the decimal text of an integer `m ≥ t.length` with
  `m < 2^53`. `"01"`, `"+1"`, `"1.0"`, `" 1"`, `"1e0"`, `"0x1"`,
  `"-0.0"` and the empty string are not canonical, so the `[[Get]]`
  calls `OrdinaryGet`, and `T` fails.
- `undefined`, `null`, `true` and `false`: `s` is `"undefined"`,
  `"null"`, `"true"` or `"false"`. None of these is canonical (B38),
  so `T` fails.
- A numeric literal of B36 item 3 has a fixed value when F1 of B40
  holds, and otherwise the same value under `NC`: a Number or a BigInt,
  as above.

**Signed zero.** The Number negative zero and the string `"-0"` give
different keys. Negative zero gives `"0"`, so it reads the element at
index 0 of a typed array that is not empty (B38 item 1), and gives
`undefined` on an empty one (item 2). The string `"-0"` gives negative
zero, so it gives `undefined` on every typed array (item 2). On an
empty typed array every canonical key misses, so B38 item 1 never
applies and item 2 gives `undefined`.

**Corrections of B38.** These fold the audit of B38:

- **Negative zero.** `T` of B38 item 1 holds for the Number negative
  zero only when `t.length > 0`. B38 now states this bound.
- **Large BigInts.** A BigInt that is not in bounds can give a
  canonical key or not, by the round trip above, and its size alone
  does not decide it. B38 no longer states that a negative BigInt
  gives a canonical negative Number. An out-of-bounds BigInt key
  follows the exact rule of `CanonicalNumericIndexString` on its
  text: item 2 gives `undefined` when the key passes the gate of
  item 2 (fixed with no premise, any key under `NC`) and is
  canonical, and otherwise `T` of B38 and B39 fails. Every BigInt `x` with
  `0 ≤ x < t.length` gives a canonical key, because
  `t.length ≤ 2^53 − 1`, so `x` is an integer below `2^53` and the
  text of `m` is its digits (fact 5).
- **The text of an integer.** B38 fact 3 stated that the text of an
  integer `x` with `0 ≤ x < 10^21` is its decimal digits. That holds
  only for `x < 2^53`: each text of `2^64` has 17 significant digits,
  such as `"18446744073709552000"`.
  B38 fact 3 now states `x < 2^53` (fact 5). A key of B38 item 1 is
  the text of a valid integer index, which is less than `2^53`, so it
  is fixed and the argument in B38 does not change.

**Result closure.** The result of item 1 is a result of a getter of
B37 item 3: a Number, or a BigInt for `getBigInt64` and
`getBigUint64`. It is a read scalar of B30 item 2, and a BigInt result
is an admitted BigInt of B33. It can go where B37 lets its results go,
and it can be an operand of B38 or of B39. The result of item 2 is
`undefined`. B39 adds item 2 to the declared reads of B30 item 2, so
the result is a read scalar with the value `undefined`. It can go only
where an `undefined` read scalar already goes (B27, readings):

- a kind test of B5, such as `typeof`, a comparison with a literal by
  the row of B5, or a comparison with another read scalar by B34;
- an argument of a lookup of B30;
- an operand of B38 or of B39 item 1. As a key its text `"undefined"`
  is not canonical, so `T` of B38 and of item 2 fails. As an offset
  it gives 0 (B38), and as a byte order it gives `false`.

It is not text: B2 item 7 takes no `undefined`. It is not a child:
B2 item 2 admits one string, a list of elements or no children. It is
not a receiver: `x.k` on `undefined` throws, so `T` excludes that
read. It is not a `use` operand, a key of B2 item 6 or an element
kind. B39 adds no text form, key rule, `use` operand class, element
kind or general property read.

**Premises.** Item 1 reads the premises of B37: SG, IN for the eight
getters, the premise on own properties and `TS`. It needs no `LE`.
The getter gives the flag `ToBoolean(y)` to `GetValueFromBuffer`, so
that step does not read the `[[LittleEndian]]` field of the agent
(B37 facts 4 and 5). Item 2 reads the premises of B36 for an element
read, so that one code can make the reads of B36, B38 and B39. Its
argument uses only SG and `TS`: it reads no prototype and no byte, so it
uses neither IN nor `LE`. For the virtual carries, SIR of B21 covers
the time from the receipt of an input chunk to the completion of its
row, as in B36. B39 adds no premise. `ToBoolean`, `ToPropertyKey`,
`ToNumber` and `CanonicalNumericIndexString` read no global binding,
so SG gets no binding. On a primitive operand they read no property
and call no function of the program. B39 coerces no object.

**`T`.** On the decoded values of the input, the receiver of item 1 is
a decoded data view of B37 with the offset bound of its item, and the
receiver of item 2 is a decoded typed array of B36 with a key that
passes the gate, is canonical and misses. The decoded kind and the byte count are
part of `≈` (B5), and corresponding read scalars are SameValue (B30,
B34). A fixed key is a function of the operand, and under `NC` each
other key is too (B40). So `T` holds in both runs or in neither. `T` of B2 item 8 is the check that each read of
B39 in the code has such a receiver and operand on the fixed input.
`ToPropertyKey` of a Number or a BigInt makes a string that the host
must allocate. The allocation premise of LLP 0126 B3 covers it, as
B2 item 8 reads it.

**Language facts.** The specification gives these facts:

1. **The byte order of a getter.** `getInt16`, `getUint16`,
   `getInt32`, `getUint32`, `getFloat32` and `getFloat64` set the byte
   order to `false` only when the argument is not present, and then
   call `GetViewValue(v, o, b', type)` with it. `getBigInt64` and
   `getBigUint64` pass the argument as it is. `getInt8` and `getUint8`
   have one parameter and pass `true`. In `v.g(o, y)` the argument is
   present, so each of the eight getters passes the value of `y`, also
   when that value is `undefined`. `ArgumentListEvaluation` evaluates
   `o` and then `y` with `GetValue`, with no conversion.
   `GetViewValue` does `RequireInternalSlot`, sets the index to
   `ToIndex(o)`, and then sets the flag to `ToBoolean(b')`. Then it
   checks the bounds and returns `GetValueFromBuffer` with that flag
   (B37 fact 4).
2. **`ToBoolean`.** It returns a Boolean unchanged. It returns `false`
   for `undefined`, `null`, `+0`, negative zero, `NaN`, `0n` and the
   empty string, and `true` otherwise. The other step of the 2025
   edition is replaced by Annex B.3.6.1, and the draft states it as a
   normative optional step. Both apply only to an object with an
   `[[IsHTMLDDA]]` slot. So on a primitive `ToBoolean` does not
   throw, reads no property and calls no function.
3. **The element read that misses.** The typed-array `[[Get]]` with a
   String key calls `CanonicalNumericIndexString(s)`. That returns
   negative zero for `"-0"`. Otherwise it sets `n` to `ToNumber(s)`
   and returns `n` when `ToString(n)` is `s`, and `undefined` when it
   is not. For a Number the `[[Get]]` returns
   `TypedArrayGetElement(t, n)`, and for `undefined` it calls
   `OrdinaryGet` (B38 fact 2). `TypedArrayGetElement` returns
   `undefined` when `IsValidIntegerIndex(t, n)` is false, and then
   reads no byte and no prototype. `IsValidIntegerIndex` is false when
   the buffer is detached, when `n` is not an integral Number, when
   `n` is negative zero or less than zero, when the view is out of
   bounds of its buffer, and when `n` is not less than the length of
   the view. Otherwise it is true.
4. **The parse of a key.** `ToNumber` of a String is
   `StringToNumber`. It parses the string with the grammar
   `StringNumericLiteral`, and gives `NaN` when the parse fails.
   `"Infinity"` with or without a sign gives an infinity. A decimal
   value goes through `RoundMVResult`. When its decimal representation
   has 20 or fewer significant digits, the result is the Number of the
   value. Otherwise the result is the Number of one of two values,
   chosen by the implementation. So `ToNumber(s)`, and with it
   `CanonicalNumericIndexString(s)`, is fixed by `s`, except for the
   text of a decimal value with more than 20 significant digits.
5. **The text of a Number.** Step 5 of `Number::toString(x, 10)` takes
   the fewest digits `k` and a digit string `d` with
   `𝔽(d × 10^(n − k))` equal to `x`, and the text denotes the value
   `d × 10^(n − k)`, with `k` significant digits. The specification
   states that the last digit of `d` is not always unique, so the text
   of such an `x` can differ between hosts and between runs (B40).
   Each text that step 5 allows has `k ≤ 17` significant digits (B40),
   so `ToNumber` of it is `x` by fact 4. When the text is unique, it is
   canonical with the Number `x`. The specification notes, as a
   guideline that is not normative, that `ToNumber(ToString(x))` is
   `x` for each Number `x` other than negative zero. For an integer
   `x` with `0 < x < 2^53` the text is the decimal digits of `x` with
   no leading zero, and F3 of B40 describes it. A negative integer gives
   `"-"` and the text of `−x`.

The draft states facts 1–5 with renamed variables and the same steps.

**Proposed congruence.** Take two completed schedules of one input of `D` under `Π`,
`ΠL` or `ΠN`, and code of `PB` with `T`, SG, IN and `TS`, and `NC` of
B40 for a String offset of item 1 that the language does not fix and
for a key of item 2 that is not fixed. The proposed comparison would give SameValue results for B39 reads
at corresponding positions.

*Proposed induction.* The argument uses well-founded induction of the claim of B30,
with the
reads of B39 as declared reads. The operands of a read are evaluated
before the read. The proposed transfer uses B6 and that induction to align the read
positions, branch tests and traversal steps. The receivers are as in the arguments in B36 and B37:
the same kind, length and bytes until the sample, and the built-in
getters. The operands are literals or read scalars, so corresponding
operands are SameValue (B5, and the claims of B30 and B35–B39 for an
earlier read), and by fact 6 of B30 they are the same value of the
language. Item 1: the index `j = ToIndex(o)` is the same integer in
both runs, as in the arguments in B37 and B38, and by fact 2 the flag
`ToBoolean(y)` is the same Boolean. By `T` no step throws. By fact 1
the getter returns `GetValueFromBuffer` at `j` plus the offset of the
view, with that flag. That is the argument in B37 with `j` in place of
the literal offset and the flag of `y` in place of the literal byte
order, the case used for the proposed SameValue result. Item 2: the key is fixed, or `NC`
holds, so by facts 4 and 5, B38 facts 1 and 3 and B40 the key `s` and
the Number `m` are the same in both runs. By `T` the key is canonical, so by fact 3
the `[[Get]]` returns `TypedArrayGetElement(t, m)`. Under SG the
receiver is a typed array that the built-in constructor made, with a
fixed length `|w| / e` (B36). Under `TS` its buffer is not detached
and the view stays in bounds. So `IsValidIntegerIndex(t, m)` depends
only on `m` and `|w| / e`, which are the same in both runs. By `T` it
is false for this case. The proposed comparison uses the associated
`undefined` result with no byte or prototype read in either run.

**Readings.** These are the facts that follow, and the facts that B39
does not claim:

- **Results.** As stated in the result closure. The arguments in B30 and
  B34 use only that corresponding read scalars are SameValue. Their
  use for comparisons, kind tests and lookups assumes the proposed
  B39 correspondence.
- **Byte order.** The flag of item 1 is a function of a read scalar,
  so the result does not depend on the `[[LittleEndian]]` field of
  either run. B39 does not claim that a result is the value that the
  producer meant.
- **Misses.** Item 2 proposes `undefined` in both runs. It
  does not claim that a key that misses tells a missing element from
  a present one by another read. B39 declares no read of the length
  or the bytes beyond those of B36.
- **No generic reads.** Under `T`, item 2 never reaches `OrdinaryGet`,
  so it reads no prototype and no own property. A key that is not
  canonical, such as `"01"`, `"undefined"` or the text of
  `-(2n ** 64n)`, a key that is not fixed without `NC`, a symbol and
  an object stay outside. Item 1 reads only the getter of B37.
- **Placement and identity.** As in B36–B38. No operand of B39 comes
  from `buffer`, `byteOffset` or identity, because they are not
  declared reads.
- **B2.** Item 3: B39 reads no binding. Item 6: the key of each element
  that a traversal produces is still an index or a literal. Item 8
  adds the receiver, offset and key checks above and the string of a
  key. Items 1, 2, 4, 5 and 7 do not change.
- **B3, `RJ`, `EX` and B4.** A read of B39 is a step of a render. It
  runs no code of the program, makes no registration, and reads and
  writes no chunk field and no decoded slot. So B3, `RJ`, `EX` and B4
  do not change.
- **B6–B8, B16 and B17.** The derivation of B6 has the reads of B39 as
  declared reads and as branch tests of B5, whose congruence is the proposed obligation above. The commit argument of B7 does not read them. The nodes of
  `ΠL` and `ΠN` read `v` only by declared reads. So B8, B16 and B17
  are proposed for inputs of `D` using the reads of B39.

**Carries.** Each identifies the scope of a proposed transfer. Item 1 has
the extent of B37, and item 2 the extent of B36:

- **Inputs of `D`.** B8, B16 and B17, for `Π`, `ΠL` and `ΠN`. The
  standalone roots `SB` of B14 and `SX` of B15 are in `D`, and are candidates for the
  proposed B39 transfer.
- **The direct carries.** The yields and returns of `SR`, `SRH`, `SW`,
  `SWH` and `SUH` hold no binary leaf (B36), so the reads do not run
  on them under `T`. For `SU` and `SJ` the receivers are as in the
  carries of B36 and B37. The operands are read scalars, which the
  scalar row of B5 gives as SameValue for each lift that reads B5, as
  in B34. That motivates the proposed transfer under their premises,
  SG, IN and `TS`. For `SJH` the proposed transfer uses the virtual
  carries below for the container only.
- **The virtual carries.** B21–B29, B31 Part 2 and B32 Part 2 give B5
  for the container. The actual run has backed views and copies, and
  the client run of the re-split has virtual slice views and copies.
  SIR of B21 holds until the completion of a row, and `TS` after it.
  As in the carries of B36 and B37, each receiver of the container has
  the same kind, length and bytes at each read in both runs. The
  operands are read scalars, which those parts give as SameValue for
  the container, as in B34. The flag, the key and its Number are
  functions of the operands (facts 1–5), and `T` compares the Number
  with the same length. The proposed extension concerns `MH`, `MXH`, `MBH`, the
  classes of B24, `MRFH`, `MRLH`, `MRUH`, `MRSH`, `MRKH`, `MRIH` and
  `MRGH`, for the container only, under the premises of those parts,
  SG, IN and `TS`. B39 does not claim that these inputs are in `D`, a
  replay of the erased run, or any host effect of a hint.

**What B39 does not claim.** No result for a key that is not
canonical, or not fixed without `NC` (B40), a symbol or an object
key, a byte order of
`getInt8` or `getUint8`, an offset that fails the `T` of B37 or B38,
or an operand that is not a literal or a read scalar. No result for
the prototype chain of a typed array, an `undefined` result used as
text, a child, a receiver or a `use` operand, a computed getter name,
`buffer`, `byteOffset`, identity, a write, a setter or the coercion
of an object. B39 adds no wire form, no tree family, no `use` operand
class, no element kind, no text form, no key rule, no premise and no
ruling.

**Limits.** Each names its first missing obligation.

- **Keys that are not canonical.** A key that is not canonical needs
  the prototype chain under IN as a declared read, with `TS` for the
  own properties.
- **Keys that are not fixed.** B40 adds `NC`, under which item 2 holds
  for each canonical key that misses. Without `NC` such a key needs a
  argument that every choice gives the same result.
- **Other operands.** A key, an offset or a byte order that is text,
  the result of arithmetic or of another operation needs a row of B5
  for that form.
- **The other limits.** As in the limits of B36–B38.

### B40: Numeric conversions in both runs

Prose-only. Earlier sections treat some numeric conversions as
functions of a value. These are the value of a numeric literal of the
code (B5, B30 item 2, B36 item 3, B37 item 3 and B39 item 2),
`StringToNumber` of a string (the comparisons of B5, B30 fact 7 and
B34 that F6 lists, the offsets of B38 item 2 and B39 item 1, and the
keys of B38 item 1 and B39 item 2), and `Number::toString` (`String(n)`
of B2 item 7 and B30 item 2, the keys of B38 and B39, and a numeric
literal key of the row `x.k` of B5). The language leaves two choices in these
conversions to the implementation: the rounding of `RoundMVResult` and
the last digit of `Number::toString`. This section separates the
conversions that the language fixes from those that need a premise. It
adds the premise `NC` for the second kind, and it corrects B2, B5,
B30, B33, B34 and B36–B39. For the language facts it reads the
ECMAScript specification: the 2025 edition and the current draft,
which state these steps with the same results. B40 adds no input, no
wire form, no tree family, no operand form, no text form and no key
rule. It adds no read other than the keys of B39 item 2 under `NC`
(corrections below). It adds one premise, `NC`. No model result is a
premise. No model run checks it.

**Language facts.** The specification gives these facts:

1. **The Number value.** `𝔽(r)`, the Number value for a real `r`, is
   the finite Number other than negative zero, or `±2^1024`, closest
   to `r`. When two are equally close, it is the one with an even
   significand, and `±2^1024` count as even. Then `±2^1024` become the
   infinities, and `+0` becomes negative zero exactly when `r < 0`. So
   a negative `r` that rounds to zero gives negative zero, and `r = 0`
   gives `+0`. The language fixes `𝔽`.
2. **Numeric literals.** `NumericValue` of a `DecimalLiteral` is
   `RoundMVResult` of its mathematical value. `NumericValue` of a
   `NonDecimalIntegerLiteral` or a `LegacyOctalIntegerLiteral` is
   `𝔽` of its value, and that of a BigInt literal is the BigInt of its
   value. So only a decimal Number literal has a choice.
3. **`StringToNumber`.** `ToNumber` of a String is `StringToNumber`.
   It parses the string with the grammar `StringNumericLiteral`, and
   gives `NaN` when the parse fails. The empty string and white space
   give `+0`. A `NonDecimalIntegerLiteral` gives `𝔽` of its value, and
   `Infinity` with or without a sign gives an infinity. A decimal value
   gives `RoundMVResult` of its value. A `-` sign negates the result,
   and gives negative zero for `+0`.
4. **`RoundMVResult(n)`.** A digit is significant when it is not zero,
   or when it has a nonzero digit to its left and to its right. When
   the decimal representation of `n` has 20 or fewer significant
   digits, the result is `𝔽(n)`. Otherwise `option1` is `n` with each
   significant digit after the 20th replaced by 0, `option2` is
   `option1` plus one unit in the 20th significant position, and the
   result is `𝔽` of an implementation-defined choice of the two. Each
   edition defines an implementation-defined facility as one that an
   external source defines. Neither requires the same choice at two
   calls or in two runs.
5. **`Number::toString(x, 10)`.** Steps 1–4 give `"NaN"`, `"0"` for
   both zeros, `"-"` and the text of `−x` for a negative `x`, and
   `"Infinity"`. Step 5 takes integers `n`, `k` and `s` with `k ≥ 1`,
   `10^(k − 1) ≤ s < 10^k` and `𝔽(s × 10^(n − k))` equal to `x`, with
   `k` as small as possible. So `k` is the fewest digits, and the value
   `s × 10^(n − k)` rounds to `x`. It is not always `x`. The step
   states that the last digit of `s` is not always unique. Steps 6–12
   make the text from `s`, `k` and `n` only, and `s` with `k` fixes
   `n`. Notes 1 and 2 are not normative. Note 2 recommends the `s`
   whose value is closest to `x`, and the even one of two.
6. **Offsets.** `ArgumentListEvaluation` passes the value of each
   argument with no conversion. `ToIndex` returns
   `ToIntegerOrInfinity(x)` when it is from 0 to `2^53 − 1`, and
   otherwise throws a `RangeError`. `ToIntegerOrInfinity` applies
   `ToNumber` and then truncates toward zero, with 0 for `NaN` and the
   zeros (B38 fact 4). So the only choice in an offset is the choice
   of fact 4 in `ToNumber` of a string.
7. **JSON.** `JSON.parse` checks the text, makes a `Script` of `"("`,
   the text and `");"`, and evaluates it. So a JSON number is a numeric
   literal, with a unary `-` for a negative number, and its value is
   `NumericValue` of fact 2. `SerializeJSONProperty` writes a finite
   Number as `ToString` of it, which is `Number::toString(x, 10)`.

The draft states facts 1–7 with renamed variables and the same steps.
Its `JSON.parse` also keeps a parse record for the context argument of
a reviver, and its `SerializeJSONProperty` also writes the raw JSON of
an object. Neither changes the steps above.

**The fixed conversions.** A conversion is **fixed** when every choice
that facts 4 and 5 allow gives the same result. Then no premise is
needed, and the result is a function of the argument in every
conforming host. These conversions are fixed:

- **F1, a numeric literal**, when it is not a `DecimalLiteral`, when
  its value has 20 or fewer significant digits, or when
  `𝔽(option1)` is `𝔽(option2)`. This includes every BigInt literal.
- **F2, `StringToNumber(s)`**, when the parse fails, when `s` is
  empty or white space, when it is `Infinity` with or without a sign
  or a `NonDecimalIntegerLiteral`, when its decimal value has 20 or
  fewer significant digits, or when `𝔽(option1)` is `𝔽(option2)`.
- **F3, `Number::toString(x, 10)`**, for `NaN`, the zeros and the
  infinities, for each integer `x` with `|x| < 2^53`, and for each `x`
  with `|x| ≥ 2^−1022` that is `𝔽(v)` of a decimal value `v` with 15
  or fewer significant digits. For an integer the text is its decimal
  digits, with `"-"` for a negative `x`.
- **F4, an offset `ToIndex(x)`**, when `x` is not a String, or `x` is
  a String with a fixed `StringToNumber(x)` (F2), or when both choices
  give the same integer or both throw.
- **F5, a key.** `ToPropertyKey(x)` of a primitive `x` that is not a
  symbol is fixed exactly when `x` is not a Number, or when `x` is a
  Number with one text: step 5 of `Number::toString` allows only one
  `s` for it (fact 5). Each Number of F3 has one text. A numeric
  literal key is fixed when its value is fixed (F1) and has one text.
  `CanonicalNumericIndexString(s)` is fixed for `"-0"`, and otherwise
  exactly when every choice of `ToNumber(s)` and of the text of its
  Number gives the same result: `undefined` in every choice, or the
  same Number `m` in every choice. It is fixed when `ToNumber(s)` is
  fixed (F2) and its Number has one text. A key of B39 item 2 is fixed
  when both steps are fixed.
- **F6, a comparison.** On primitive operands, a comparison reaches
  `StringToNumber` in these cases only, in either operand order
  (B30 fact 7, B34 facts 3 and 4):
  - `==` and `!=` of a String with a Number, and of a String with a
    Boolean, which `ToNumber` first makes a Number;
  - `<`, `<=`, `>` and `>=` of a String with a Number, a Boolean,
    `null` or `undefined`, where `ToNumeric` converts both operands.

  Such a comparison is fixed when `StringToNumber` of the string is
  fixed (F2), or when every choice gives the same boolean. A
  relational comparison of a String with `undefined` is always fixed:
  `ToNumber(undefined)` is `NaN`, so `IsLessThan` gives `undefined`
  and the result is `false` for each choice. No other comparison of
  B5, B31, B32 and B34 reaches `StringToNumber`. `===` and `!==`
  convert nothing. `==` of a String with `null` or `undefined` gives
  `false` with no conversion, and `!=` gives `true`. Either operator
  with a String and a BigInt uses `StringToBigInt`. A relational
  comparison of two Strings compares code units. A relational
  comparison of a String with a BigInt uses
  `StringToBigInt`. The other pairs convert only a Boolean, `null` or
  `undefined` by `ToNumber`, which has no choice, or compare
  mathematical values. The String can be a read scalar or a string
  literal. A literal has the same text in both runs, but its parse
  can still have a choice.
- **F7, text.** `String(n)` is fixed when `n` is of F3. So the text of
  a traversal index, a length, a byte length, the result of `getInt8`
  to `getUint32`, an element of a kind with integer Numbers, and a
  special number of B28 is fixed. `String(x)` of a BigInt is fixed
  (B33 facts 1 and 2), and so is a concatenation of B2 item 7 with
  only fixed parts (B30 fact 7).

*Prose derivation of F3.* For an integer `x` with `0 < x < 2^53`, the
digits of
`x` without trailing zeros are one choice of step 5, so `k` is at most
their count `k0`. Every integer from 1 to `2^53` is a Number, so a
value that rounds to `x` is within one half of `x`, and within
`2^−53` of `x` when `x` is 1. A value `s × 10^(n − k)` with `n ≥ k` is
an integer, so it is `x`. A value with `n < k` has a nonzero last
digit after the point. Then `n` is the count of digits of its integer
part. When `x` is not a power of 10, that part has as many digits as
`x`, so `k > n ≥ k0 ≥ k`, which is false. When `x` is a power of 10,
`k0` is 1, so the value is one digit below 1. It is not within one
half of an `x ≥ 10`, and not within `2^−53` of 1. So the value is `x`,
and `s` is the digits of `x` without trailing zeros. A negative
integer gives `"-"` and the text of `−x` (step 3). For a decimal `v`
with at most 15 significant digits, `v` is one choice, so `k ≤ 15`.
Let `|x|` be from `2^e` to `2^(e + 1)` with `e ≥ −1022`. The values
that round to `x` form an interval of length at most `2^(e − 52)`,
which is at most `2^−52 × |x|`. Take two different choices of `k`
digits, and let `10^(n − 1)` be at most the smaller. They differ by at
least `10^(n − k)`, which is at least `10^(n − 15)`. The smaller one
is less than `10^n`, so `|x|` is less than `10^n` plus the length, and
the length is less than `10^(n − 15)`. So one choice of `s` is left.

**Choices that are not fixed.** These examples were checked with exact
rational arithmetic:

- `2^−1074` has five texts, `"3e-324"` to `"7e-324"`, each with one
  digit.
- `2^53` has two texts, `"9007199254740992"` and
  `"9007199254740993"`, because `2^53 + 1` rounds to `2^53` by the
  even significand. So the bound `2^53` of F3, B38 fact 3 and B39
  fact 5 cannot be raised.
- `2^64` has three texts, `"18446744073709551000"`,
  `"18446744073709552000"` and `"18446744073709553000"`, each with 17
  significant digits.
- The string or decimal literal
  `0.9999999999999999444888487687421729788184166` has 43 significant
  digits. `option1` is `0.99999999999999994448`, below the midpoint
  `1 − 2^−54` of `1 − 2^−53` and 1, so it gives `1 − 2^−53`. `option2`
  is `0.99999999999999994449`, above the midpoint, so it gives 1. As
  an offset of B38 item 2 it gives `ToIndex` 0 or 1, both in bounds of
  a view with two or more bytes, so the getter reads different bytes.
  Against the literal `1`, `<` gives `true` or `false` (B5, B34).
  Against `true`, `==` gives `false` or `true`, and `<` gives `true` or
  `false`. As a numeric literal of B36 item 3 it is an integer index
  or not.
- The string `2.4703282292062327208828439643411068618254e-324` has 41
  significant digits and is just above `2^−1075`, the midpoint of `+0`
  and `2^−1074`. `option1` is below the midpoint and gives `+0`, and
  `option2` is above it and gives `2^−1074`. Against `null`, `>` gives
  `false` or `true`, and against `false`, `==` gives `true` or
  `false`.
- The literal key `18446744073709551616` has 20 significant digits, so
  its value is `2^64` by F1. Its three texts above are three different
  keys, so `x[18446744073709551616]` of the row `x.k` of B5 can read
  different fields without `NC`.

**`NC`, one numeric conversion.** On the client, each choice of facts
4 and 5 is a fixed function of its argument, the same in both runs:
`RoundMVResult` gives the same Number for the same value, and step 5
of `Number::toString` gives the same `s` for the same Number. As `LE`
and `DI`, it is a premise about the client of the two runs. Facts 4
and 5 do not give it. A client that applies one rule for
`RoundMVResult` and the rule of Note 2 for step 5 meets it, but this
LLP does not check a client. For the virtual carries, the client run
of the re-split runs on the same client, so `NC` covers it. `NC` is a
premise only for code with a conversion that is not fixed. Code whose
conversions are all fixed needs no `NC`.

**Proposed congruence.** Take two completed schedules of one input of `D` under `Π`,
`ΠL` or `ΠN`, and code of `PB` with `T` and the premises of its reads.
The proposed comparison covers conversions of a numeric literal, of
`StringToNumber`, of
`ToIndex`, of `ToPropertyKey`, of `CanonicalNumericIndexString` and of
`Number::toString` that a declared read, a form of B30 item 2 or text
of B2 item 7 makes. The target is equality at corresponding
positions, using fixed conversions or the `NC` premise.

*Proposed induction.* The argument uses well-founded induction of the claim of B30,
with each
conversion as a step of the form or the read that makes it. The code
is the same in both runs, so a literal has the same text. The argument
of each other conversion is evaluated before it, so by the induction
and B5 it is SameValue in both runs, and so it is the same value of
the language (B30 fact 6). A fixed conversion gives the same result
for every choice. Under `NC` each choice is the same function of the
same argument in both runs. The proposed conversion transfer composes facts 1–6 with the
steps that have no choice.

**Corrections.** These fold the audit of B30–B39:

- **B2 item 7, B5 and B33.** `String(n)` gives the same string in both
  runs when `n` is of F3, and otherwise under `NC`. So a concatenation
  or a template of B2 item 7 and B33 gives the same string under `NC`
  when one of its parts is `String(n)` of such an `n`.
- **B5, B30 and B34.** A numeric literal gives the same value by F1 or
  under `NC`. A comparison that reaches `StringToNumber` gives the
  same boolean by F6 or under `NC`: a String with a Number by any of
  the six operators that convert, a String with a Boolean by the same
  six, and a String with `null` by a relational operator. B40 first
  named only a String with a Number. A String with `null` or
  `undefined` by `==` or `!=` converts nothing. B30 fact 7 and B34 fact 6
  state that each result is a function of the values. That holds
  for the fixed conversions, and under `NC` for the others. The proposed SameValue closure of B30 uses that condition.
- **B36 item 3 and B37 item 3.** A numeric literal whose value is a
  nonnegative integer has that value by F1 or under `NC`. A decimal
  literal with 20 or fewer significant digits is always fixed.
- **B38 item 1.** Every key that `T` admits is fixed: a valid integer
  index is an integer below `2^53`, and so is a BigInt in bounds. So
  its text and its parse are fixed (F2, F3), and item 1 needs no `NC`.
- **B38 item 2 and B39 item 1.** An offset that is not a String is
  fixed. A String offset is fixed by F4, and otherwise needs `NC`.
  The byte order of B39 item 1 has no choice, because `ToBoolean`
  converts no number.
- **B38 fact 3.** Step 5 takes the fewest digits `k`, not the smallest
  `s`, and the value `s × 10^(n − k)` rounds to `x` (fact 5).
- **B39 item 2.** The fixed key of B39 is F5, and the sufficient
  conditions that B39 states imply it. B39 item 2 admitted only a
  fixed key, but its claim read `NC` for a key that only `NC` admits.
  Item 2 now states one gate for both: with no premise the key is
  fixed, and under `NC` every key passes, with the canonical and miss
  conditions checked on the client. B2 item 8, the row of B5 and the
  `T` and the argument in B39 read the same gate. Under `NC` the text,
  the Number and the result of `CanonicalNumericIndexString` are the
  corresponding values in both runs. The proposed transfer to
  B39 uses these values to align the `T` check. B39 does not admit a key that is not
  fixed without `NC`.
- **B5, the record row.** The row `x.k` of B5 declares a key that the
  code writes as a literal: an IdentifierName after `.`, or a string
  literal or a numeric literal between brackets. No computed key is in
  this row. An IdentifierName and a string literal are their own key,
  with no conversion. A numeric literal key is `ToString` of its value,
  which `GetValue` gives by `ToPropertyKey`: the digits for a BigInt
  literal, and `Number::toString` of `NumericValue` for a Number
  literal. The key is fixed by F5, and otherwise the same in both runs
  under `NC`. B41 reads the keys of its operands in the same way.
- **`T`.** When `T` of B2 item 8 depends on a conversion that is not
  fixed, it is a check on the fixed input, the code and the client
  under `NC`.

**The decode of numbers.** B40 does not change the equality of the
decoded values (B5). The family LLPs describe the proposed relation, and this LLP takes it
as a premise (Boundary contract). For the scope of B40: the pinned
server keeps a finite Number other than negative zero as it is
(`Source packages/react-server/src/ReactFlightServer.js:4061@f732f2ad70f3`),
and the client parses a row with `JSON.parse`
(`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`).
When a row holds a JSON number that `SerializeJSONProperty` wrote, its
text is a choice of step 5 with `k` significant digits (fact 7), and
`k ≤ 17` for each finite Number `x` other than a zero. Let
`10^(n − 1) ≤ |x| < 10^n`. The values with 17 significant digits are
the multiples of `10^(n − 17)`, which is at most `10^−16 × |x|`, so
one is within `5 × 10^−17 × |x|` of `|x|`. Each real at a distance
less than `2^−54 × |x|` from a normal `|x|`, or less than `2^−1075`
from a subnormal `|x|`, rounds to `|x|` (fact 1). The bound for a
subnormal is strict: at a distance of exactly `2^−1075` the tie goes
to the even significand, and that is not `|x|` when the significand of
`|x|` is odd. `5 × 10^−17 × |x|` is less than both bounds. So
`NumericValue` of the text has 20 or fewer significant digits and is
`𝔽` of its value, which is `x` by step 5. So this decode has no
choice in either run, also when the text differs between two server
runs. B40 claims nothing for a JSON number with more than 20
significant digits that the pinned server did not write.

**Carries.** `NC` and the fixed conversions have the extents of the
reads that use them: the inputs of `D` for `Π`, `ΠL` and `ΠN` (B8,
B16 and B17), the direct carries under their premises, and the virtual
carries for the container only, as B30, B33–B39 and B41 state. B40 does
not claim that the inputs of the virtual carries are in `D`.

**What B40 does not claim.** No result for a conversion that is not
declared, such as `Number(x)`, unary `+`, arithmetic, `parseInt`,
`parseFloat`, `toFixed`, `toPrecision`, `toExponential`,
`toLocaleString` or a radix other than 10. No claim that a client
meets `NC`, that a text is the shortest or closest one, or that a
result is the value that the producer meant. B40 adds no wire form, no
tree family, no `use` operand class, no element kind, no text form, no
key rule and no ruling.

**Limits.** Each names its first missing obligation.

- **A client without `NC`.** Code with a conversion that is not fixed
  needs an argument that every choice gives the same final tree.
- **Other conversions.** A conversion that this section does not list
  needs a row of B5 for that form.

### B41: Presence and own keys of a decoded plain record

Prose-only. B5 up to B40 declares no presence read of a record (B5,
L4 of B10). This section adds these reads to B5: `k in x` and
`Object.hasOwn(x, k)` on a decoded plain record `x`, and
`Object.keys(x)` on an ordered record `x`, with the reads `ks.length`
and `ks[i]` of the key list `ks` that it returns. The prose argument
motivates a proposed congruence for inputs of `D` under B1–B4 and
identifies candidate transfers from earlier lifts. It separates own presence
from inherited presence. It adds the global `Object` to SG of B2
item 3, and it reads `NC` of B40 for a key that the language does not
fix. For the language facts it reads the ECMAScript specification: the
2025 edition and the current draft, which state these steps with the
same results. B41 adds no input, no wire form, no tree family, no
`use` operand class and no element kind. No model result is a premise.
No model run checks the reads.

**The receivers.** A **decoded plain record** is a value that the row
`x.k` of B5 reads as a record: a plain record of the input as the
client decodes it, with the own fields of LLP 0107 and LLP 0159 B12
item 2, and without the fields that R-087 projects out. An **ordered
record** is a decoded plain record whose own-key order is part of the
observation that the lift reads:

- in the inputs of `D`, each record of a tree of LLP 0159 B12 and B19,
  with B20–B25. Their observation gives the same own keys in the same
  order (LLP 0159 B12 and B19), and with `undefined` the other fields
  in the same order (LLP 0159 B21);
- in the direct carries, the root `v` of B11 (Claim A) and the record
  `o` of B13 step 7, which the lifts give with their own fields in
  order.

Other records, such as the records of the ordinary part of the base
input and the root `R` of the mixed inputs, are decoded plain records
but not ordered records. This LLP reads their own fields from their
observation, but not the order of their keys. These are not receivers of B41: a result object
`{done, value}`, the wrapper of a handle or of an `X` reader, a chunk,
an array, a Map, a Set, a Date, a Blob, a binary leaf, the thenable of
a Promise, a symbol and every other value. Their shape is outside `≈`
(B5, LLP 0157 B7), or B5 reads them by other rows.

**The admitted reads.** A read of B41 is one of these, in code of
`PB`:

1. **Presence.** `k in x`, with a decoded plain record `x` and a key
   operand `k`.
2. **Own presence.** `Object.hasOwn(x, k)`, with a decoded plain
   record `x` and a key operand `k`.
3. **Own keys.** `ks = Object.keys(x)`, with an ordered record `x`.
4. **The key list.** `ks.length`, and `ks[i]` with a list index `i`
   less than `ks.length`, on a key list `ks` of item 3. The lists of
   `Object.getOwnPropertyNames(x)` and `Reflect.ownKeys(x)` of B45 are
   also key lists. A traversal of B2 item 6 goes over `ks` by index,
   as over a dense array. A **list index** is a traversal index of B2
   item 6, or a Number literal, not a BigInt or a string literal. The
   value of a Number literal is fixed by F1 of B40, or else the same in
   both runs under `NC`. A `NumericLiteral` has no sign, so `-1` is a
   unary expression and not a list index, and a traversal index starts
   at `0`. `T` checks that the value is a nonnegative integer below
   the length before `ToPropertyKey` makes its key, so the key is the
   decimal digits of that integer with no sign, which F3 fixes, and an
   own element of the list (B44 correction 1, B45 correction 2). B46
   also admits an index that is a read scalar or a list element of B30
   item 2, with the same check in `T`.

A **key operand** is a `Literal` of B30 item 2 or a read scalar of B30
item 2: `undefined`, `null`, a boolean, a Number, a BigInt or a
string, an element `ks[i]` and the key `p[0]` of a pair of B44
included. It is not an object, a symbol,
text, a traversal index, a list element or the result of arithmetic,
of a kind test, a comparison, a `has`, a read of B41 or another
operation. Code reads the global `Object` by that name and the method
by the name `hasOwn` or `keys` on it, and calls it with exactly the
arguments above. There is no optional access or call, no `call`,
`apply` or `bind`, and no method that code keeps in a binding.

**The safe own check.** `x.hasOwnProperty(k)` is not admitted.
`[[Get]]` reads the property `hasOwnProperty` on `x` first, and
LLP 0107 admits a record field with that key. On such a record the
read gives a decoded value, and the call throws or does not call the
built-in. `Object.hasOwn` reads the global `Object`, which SG makes
the built-in, and the property `hasOwn` of the intrinsic `%Object%`,
which IN keeps unmodified. So no decoded field can shadow it.

**Uses of the results.**

- **Presence results.** `k in x` and `Object.hasOwn(x, k)` give a
  boolean. It is a form of B30 item 2, as the result of a comparison
  is. So it can be a branch test of B5, an argument of a lookup of B30
  or an operand of a comparison with a literal. It is not a read
  scalar, so it is not an operand of B34 or a key operand of B41.
- **The key list.** `ks` is a new Array of the client realm, not a
  decoded value, and it is not part of `≈`. Code uses it only as the
  receiver of item 4 and in a traversal by index. It is not text, a
  child, a `use` operand, a lookup argument, a comparison operand, a
  key or a receiver of another read. Code does not call a method of it,
  such as `map`, `forEach`, `sort`, `join`, `includes` or `indexOf`,
  and does not iterate, spread, test the identity of, or write to it.
  The key of each element that a traversal produces is still the index
  or a literal (B2 item 6), not an element of `ks`.
- **The reads of item 4.** `ks.length` is a Number and `ks[i]` is a
  string. Both are read scalars of B30 item 2. So they go only where a
  read scalar goes: text of B2 item 7, a comparison of B5 or B34, a
  lookup argument of B30, a key operand of B41 and an operand of B38
  or B39.
- **Value reads with a computed key.** `x[ks[i]]` and `x[k]` with a
  read scalar `k` read a value with a computed key. The row `x.k` of
  B5 takes only a literal key (B40). B42 admits these reads for an own
  or a missing key.

**`T`.** On the decoded values of the input, the receiver of items
1 and 2 is a decoded plain record, the receiver of item 3 is an
ordered record, each key operand is a `Literal` or has a scalar kind,
and each index of item 4 is a nonnegative integer below `ks.length`.
The proposed congruence would preserve the decoded kind in `≈` (B5),
the length of `ks`, and the index (item 4), so that the two runs would
agree on `T`. `T` of
B2 item 8 is the check that each read of B41 in the code has such a
receiver and operand on the fixed input. `ToPropertyKey` of a Number
or a BigInt makes a string, and `Object.keys` makes an Array. The
allocation premise of LLP 0126 B3 covers them, as B2 item 8 reads it.

**The client record.** The following source facts and proposed correspondences
explain the record premises used below:

1. **Made by `JSON.parse`.** The client parses a row with
   `JSON.parse`, with no reviver
   (`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`).
   An object of the parse is an ordinary object with the prototype
   `%Object.prototype%` of the client realm, and its own properties are
   data properties with string keys that are enumerable and
   configurable, made in the order of the text (fact 6). In
   `ParseJSON` no member sets a prototype, and a member `"__proto__"`
   makes an own data property (B42 fact 4 and correction 1).
2. **The revival.** In the same parse the plain-record branch deletes
   an own key `__proto__`
   (`Source packages/react-client/src/ReactFlightClient.js:6544@f732f2ad70f3`),
   and writes each other field back with an ordinary assignment, or
   deletes it when it revives to `undefined`, in a walk of its own keys
   with `for…in` and an own check
   (`Source packages/react-client/src/ReactFlightClient.js:6542@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`,
   `Source packages/react-client/src/ReactFlightClient.js:6551@f732f2ad70f3`).
   An assignment to an existing writable own data property changes
   only its value: the key, its place in the order and its attributes
   stay (fact 6). A deletion removes one key and keeps the order of
   the others. The proposed comparison uses matching deleted keys (B27, LLP 0161
   B14, B42 correction 2).
3. **No later change.** After the parse, the write sites of `WS` write
   only a slot that already holds a value: a slot that waits holds
   `null`, not `undefined`, so no fill adds or deletes a key
   (B4, LLP 0161 B14). The accessor that the client can define on a
   decoded parent is made only in development (B4). The program writes
   no decoded value (B1), and the renderer writes none (B2 item 3). No
   write site sets a prototype. So from the parse to the sample the
   own keys of the record, their order, their attributes and its
   prototype do not change.
4. **Agreement.** The proposed comparison requires corresponding records to have the
   same own keys: `≈`
   includes field presence (LLP 0107 B3), the record row of B5 states
   it, and the comparison uses matching removals of `undefined` fields under R-087
   (LLP 0159 B21, B27). For an ordered record `≈` also gives the same
   order of the keys.

**Language facts.** The specification gives these facts:

1. **`in`.** `RelationalExpression in ShiftExpression` evaluates the
   left and then the right operand with `GetValue`. It throws a
   `TypeError` when the right value is not an object, and otherwise
   returns `HasProperty(x, ToPropertyKey(k))`.
2. **The key.** `ToPropertyKey` applies `ToPrimitive` with the hint
   string, which returns a primitive unchanged, returns a symbol
   unchanged, and otherwise returns `ToString` of the value. `ToString`
   gives `"undefined"`, `"null"`, `"true"` and `"false"`, a string
   unchanged, `BigInt::toString(x, 10)` for a BigInt and
   `Number::toString(x, 10)` for a Number (B40 fact 5). On a primitive
   key operand these steps do not throw, read no property and call no
   function of the program.
3. **Presence.** `HasProperty(O, P)` returns `O.[[HasProperty]](P)`.
   For an ordinary object this is `OrdinaryHasProperty`: it returns
   `true` when `O.[[GetOwnProperty]](P)` is not `undefined`, and
   otherwise returns `parent.[[HasProperty]](P)` for the prototype
   `parent`, or `false` when it is `null`. `%Object.prototype%` has the
   internal methods of an ordinary object, except `[[SetPrototypeOf]]`,
   and its prototype is `null`. So for a decoded plain record, `in` is
   own presence, or else presence of an own property of
   `%Object.prototype%`. `OrdinaryGetOwnProperty` returns a descriptor
   and calls no getter, so no accessor runs.
4. **Own presence.** `Object.hasOwn(O, P)` applies `ToObject` to `O`,
   which returns an object unchanged, then `ToPropertyKey` to `P`, and
   returns `HasOwnProperty`. That is `true` exactly when
   `[[GetOwnProperty]]` is not `undefined`. It reads no prototype.
5. **Own keys.** `Object.keys(O)` applies `ToObject` and returns
   `CreateArrayFromList` of `EnumerableOwnProperties(O, key)`. That
   takes the list of `O.[[OwnPropertyKeys]]()`, which is
   `OrdinaryOwnPropertyKeys` for an ordinary object: the array index
   keys in ascending numeric order, then the other string keys in the
   order of their creation, then the symbols. It keeps each string key
   with an own enumerable descriptor, and reads no value.
   `CreateArrayFromList` makes a new Array with `%Array.prototype%`
   and an own data element at each index below its length. An array
   index is a key `s` for which `CanonicalNumericIndexString(s)` is an
   integral Number from `+0` to `2^32 − 2`. When it is, `s` is the
   decimal digits of an integer below `2^53`, so the test is fixed for
   each string (B40 F2 and F3). So the list is a function of the own
   keys and the order of their creation.
6. **The parse and the writes.** An object of `JSON.parse` is made by
   `OrdinaryObjectCreate(%Object.prototype%)`, and each member defines
   an own data property in the order of the text. `OrdinarySet` on an
   existing writable own data property defines only `[[Value]]`.
   `OrdinaryDelete` removes a configurable own property.
7. **Host properties.** A conforming implementation can provide
   properties that the specification does not describe. So the
   language does not fix the own keys of `%Object.prototype%`. A3 keeps
   that object unmodified in each run. Each realm has its own
   intrinsics, so two runs can have two such objects. `OP` of B42
   states the agreement of their keys that `in` needs.

The draft states facts 1–7 with renamed variables and the same steps.

**Proposed correspondence.** Compare two completed schedules of one input of `D` under `Π`,
`ΠL` or `ΠN`, and code of `PB` with `T`, SG with `Object`, IN, A3 and
`WS`, `OP` of B42 for `in` at a key that is not own, and `NC` of B40
for a key operand whose key the language does not fix and for a
Number literal index of item 4 whose value it does not fix. The comparison would require the
following at corresponding positions:

- **Own presence.** `Object.hasOwn(x, k)` would give the same boolean in
  both runs.
- **Presence.** `k in x` would give the same boolean in both runs. It is
  `true` for an own key. For a key that is not own, it is `true` in
  each run exactly when the key is an own key of the unmodified
  `%Object.prototype%` of the client realm of that run, and `OP` makes
  the two booleans the same.
- **Own keys.** `Object.keys(x)` would give lists of the same length with
  the same strings in the same order, so `ks.length` and `ks[i]` would give
  the same Number and the same strings in both runs.

*Proposed induction.* The argument uses well-founded induction of the claim of B30,
with the
reads of B41 as declared reads. The proposed induction would use B6 to align read positions, branch
tests and traversal steps. It would pair corresponding receivers and
SameValue operands (B5, and the claims of B30 and B34–B41 for an earlier
read), so by fact 6 of B30 they are the same values of the language.
That pairing would give the same string `P = ToPropertyKey(k)`: by
F5 of B40 when it is fixed, and otherwise under `NC` (fact 2). By
client facts 3 and 4 the argument would require the same own keys at
the read. Under that premise, `HasOwnProperty` gives the same boolean
(fact 4). When `P`
is own, `in` gives `true` in both runs. When it is not, the prototype
of each record is the `%Object.prototype%` of the client realm of its
run (client facts 1 and 3), which A3 keeps unmodified in that run. By
`OP` item 1 of B42 both have an own property with the key or neither
has, so `in` gives the same boolean (facts 3 and 7). The argument does
not assume that the two runs share one realm. For ordered records with corresponding own keys in the same order, each own property is an enumerable data property with
a string key (client fact 1), and so `Object.keys` gives the same list
(fact 5). `ks` is a new Array, and no step writes it after its
creation, so item 4 reads the same length and elements. The value of
a list index is the same in both runs, and by `T` it is a nonnegative
integer below the length before its key is made, so the key is fixed
(F3) and own, and the read reads no prototype. By `T` no step
throws. No step reads the value of a field, runs a getter or calls a
function of the program, and no step writes a decoded slot.

**Readings.** These explain the read semantics and the proposed
comparison:

- **Own and inherited presence.** `Object.hasOwn` reads only own keys.
  `in` reads the own keys and then `%Object.prototype%`. For a field
  that the revival deletes, `Object.hasOwn(x, "k")` is `false` and
  `"k"` is not in `Object.keys(x)` in both runs, and `"k" in x` is
  `true` in each run exactly when the `%Object.prototype%` of that run
  has the key, such as `constructor`, which would agree under `OP`. B41 does not claim which keys `%Object.prototype%` has.
- **R-087.** The reads see the decoded record. They do not tell an
  authored `undefined` field from an absent one, and B41 does not
  claim that `{}` and `{k: undefined}` give the same rows.
- **Keys.** `"1"` and `1` give the key `"1"`, and `null` gives
  `"null"`. A Number key such as `2^64`, whose text has a choice, needs
  `NC` (B40). A BigInt key is fixed.
- **Order.** The order of `Object.keys` puts the array index keys
  first, in ascending order. The proposed comparison uses that order
  in the observation.
- **B2.** Item 3: SG gets `Object`. Item 6: a traversal can go over a
  key list. Item 7: an element of a key list is a string from a
  declared read. Item 8 adds the receiver, key and index checks above,
  the string of a key and the key list. Items 1, 2, 4 and 5 do not
  change.
- **B3, `RJ`, `EX` and B4.** A read of B41 is a step of a render. It
  runs no code of the program, makes no registration, and reads and
  writes no chunk field and no decoded slot. So B3, `RJ`, `EX` and B4
  do not change.
- **B6–B8, B16 and B17.** The derivation of B6 has the reads of B41 as
  declared reads and as branch tests of B5, whose congruence is the proposed obligation above. The commit argument of B7 does not read them. The nodes of
  `ΠL` and `ΠN` read `v` only by declared reads. So B8, B16 and B17
  are proposed for inputs of `D` using the reads of B41.

**Carries.** Each identifies the scope of a proposed transfer:

- **Inputs of `D`.** B8, B16 and B17, for `Π`, `ΠL` and `ΠN`. The
  standalone roots `SB` of B14 and `SX` of B15 are in `D`, and are candidates for the
  proposed B41 transfer.
- **The direct carries.** B11–B13 and B18–B20 propose transfers of B5 for `SR`, `SRH`,
  `SU`, `SUH`, `SW`, `SWH`, `SJ` and `SJH`, with `≈` of their families.
  The presence reads use only that corresponding records have the same
  own keys, which the record row of B5 states for each lift that reads
  B5, and the unmodified `%Object.prototype%` of each run, which IN
  keeps, with `OP` of B42 for `in` at a key that is not own. The key
  operands are SameValue as in B34. The proposed transfer of items 1 and 2 concerns these
  inputs, under their premises and SG with `Object`. The proposed transfer of items 3 and 4
  concerns only the ordered records of the direct carries: the root
  `v` of B11 and the record `o` of B13 step 7. For `SRH`, `SUH`, `SWH`
  and `SJH` the claim is for the container where the lift is for the
  container.
- **The virtual carries.** B21–B29, B31 Part 2 and B32 Part 2 propose transfers of B5
  for the container with `≈` of the base input `B`, through the slice
  transfers and the client run of the re-split, and transfers of L1–L3
  for the actual run. The client run of the re-split parses its rows with the
  same client, so the proposed comparison uses client facts 1–3 for it. No string of a hint
  model begins with `$` (KH3 of LLP 0156 B13), so the hint path writes
  no decoded slot. The proposed transfer of items 1 and 2 concerns `MH`, `MXH`, `MBH`, the
  classes of B24, `MRFH`, `MRLH`, `MRUH`, `MRSH`, `MRKH`, `MRIH` and
  `MRGH`, and the proposed transfer of items 3 and 4 concerns the records of the trees of
  `MRFH`, `MRLH`, `MRUH`, `MRSH`, `MRKH`, `MRIH` and `MRGH`, whose
  order LLP 0156 B16–B22 carry from LLP 0159 B19–B25. The proposed transfers concern
  the container only, under the premises of those parts and SG with
  `Object`, with `OP` of B42 for `in` at a key that is not own. B41
  does not claim that these inputs are in `D`, a replay
  of the erased run, or any host effect of a hint.

**What B41 does not claim.** No result for a receiver that is not a
decoded plain record, for `Object.keys` of a record that is not an
ordered record, for a key operand that is not a literal or a read
scalar, for an index of item 4 that is not a list index, or for a
Number key or a Number literal list index that the language does not
fix without `NC`. No claim on the own keys of `%Object.prototype%`,
on property descriptors, on non-enumerable or symbol keys, or on the
value of a field read with a computed key (B42 adds it for an own or
a missing key). No claim on `in` at a key that is not own without `OP` of B42. B41 adds no wire form, no tree family,
no `use` operand class, no element kind, no key rule of B2 item 6 and
no ruling. It adds `Object` to SG and no other premise.

**Limits.** Each names its first missing obligation.

- **Other forms.** `x.hasOwnProperty(k)` needs a argument that the method
  that it reads is the built-in, which fails for a record with an own
  field `hasOwnProperty`. `Object.prototype.hasOwnProperty.call`,
  `Reflect.has`, `for…in`,
  `Object.getOwnPropertyDescriptor`, spread and serialization each
  need a row of B5. B43 adds `Object.values`, B44 adds
  `Object.entries`, and B45 adds `Object.getOwnPropertyNames` and
  `Reflect.ownKeys` of an ordered record. B46 adds a read scalar or a
  list element as the index of a list.
- **Other receivers.** A result object, a wrapper, an array, a
  collection, a Date, a Blob, a binary leaf or a chunk needs its shape
  in `≈` (B5, LLP 0157 B7). A Proxy runs traps. No decoded record is a
  Proxy, and the class has no other.
- **Own-key order of other records.** `Object.keys` of a record that
  is not an ordered record needs the order of its own keys in the
  observation of its family.
- **Other keys.** A symbol or an object key, and a key from text,
  arithmetic or another operation, needs a row of B5 for that form.
  `ToPrimitive` of an object can call a function of the program.
- **Value reads with a computed key.** B42 adds `x[k]` with a key
  operand of B41 for an own or a missing key. An inherited value needs
  the limits of B42.
- **A client without `NC`.** A Number key whose text the language does
  not fix, and a Number literal list index whose value it does not
  fix, need a argument that every choice gives the same result.
- **The other limits.** As in the limits of B30–B40.

### B42: Value reads of a decoded plain record with a computed key

Prose-only. B5 up to B41 declares a value read of a record only with
a key that the code writes as a literal (the row `x.k` of B5, B40).
This section adds the read `x[k]` on a decoded plain record `x` of
B41, with a key operand `k` of B41. It admits the read only when the
key is an own key of `x`, or when the client realm has no property
with that key on the prototype of `x`. It reads no inherited property.
The prose argument explains the proposed extension of the congruence of the read to every input of
`D`, with the
premises of B1–B4, and states where the earlier lifts carry it. It
adds the premise `OP` on the `%Object.prototype%` of the two client
realms, and with `OP` it repairs the inherited reads of B5, B27 and
B41, which read one object in both runs. It folds the audit of B41.
For the language facts it reads the ECMAScript specification: the
2025 edition and the current draft, which state these steps with the
same results. B42 adds no input, no wire form, no tree family, no
`use` operand class, no element kind and no key rule of B2 item 6. No
model result is a premise. No model run checks the read.

**The read.** A read of B42 is `x[e]`, in code of `PB`, with these
parts:

1. **The receiver.** `x` is a decoded plain record of B41. Every
   decoded plain record is a receiver, not only an ordered record. It
   is not a result object, a wrapper, a chunk, an array, a Map, a
   Set, a Date, a Blob, a binary leaf, the thenable of a Promise, a
   key list of B41, a value list of B43, an entry list or a pair of
   B44 or another value (B41).
2. **The key.** The value of `e` is a key operand of B41: a `Literal`
   of B30 item 2 or a read scalar of B30 item 2, the elements `ks[i]`
   of B41, the keys `p[0]` of B44 and the scalar results of earlier
   reads of B42 included. It
   is not an object, a symbol, text, a traversal index, a list
   element, or the result of arithmetic, of a kind test, a comparison,
   a `has`, a presence read of B41 or another operation. Let
   `P = ToPropertyKey(k)`.
3. **The form.** The code evaluates `x[e]` as a value. It does not
   assign to it, delete it, call it or use optional access `x?.[e]`.
   It does
   not read it through `Reflect.get`, a destructuring pattern, a
   spread or a helper.
4. **Own or missing.** On the decoded values of the input, in the
   client realm of each run, one of these holds:
   - **own:** `P` is an own key of `x`;
   - **missing:** `P` is not an own key of `x`, and the
     `%Object.prototype%` of that realm has no own property `P`.

   When `P` is not an own key of `x` and the `%Object.prototype%` has
   an own property `P`, data or accessor, the read is not admitted.
   Examples are `constructor`, `toString` and `hasOwnProperty`, and
   `__proto__` in a host that provides the accessor of the 2025
   edition 20.1.3.8. A record of the client never has an own key
   `__proto__` (correction 1 below), so `x["__proto__"]` is never
   own.

The result is the value of the own data property `P` of `x` for an
own key, and `undefined` for a missing key.

**Uses of the result.** For an own key the result is the decoded value
of the field `P` of `x`: the value that the row `x.k` of B5 gives
with the literal key `P`. It goes where the result of `x.k` goes, by
the rows of B5 and B30–B42 for its kind. This adds no `use` operand
class: an operand of `use` is still an admitted chunk (B2 item 5),
and `x[k]` reaches one only at a position that `x.P` reaches. For a
missing key the result is `undefined`, a read scalar of B30 item 2
with the uses of a read scalar `undefined`: a kind test and a
comparison with a literal (B27), a comparison of B34, a lookup
argument of B30 and a key operand, never text. A scalar result is a
read scalar of B30 item 2, so it can be a key operand of B41 or of a
later read of B42. An `undefined` key operand gives the key
`"undefined"`, which the language fixes (B41 fact 2), and that read is
admitted only when the key is own or missing, as for every key
(B43 correction 2). Each such read is
evaluated after the read that gives its key, so the reads of a
component form a finite well-founded order (B6 and the induction of
B30). An object result is a decoded value. It is a receiver of the
rows of B5 for its kind, and not a key operand.

**`T`.** On the decoded values of the input, the receiver is a decoded
plain record, the key operand is a `Literal` or has a scalar kind, and
the key `P` is own or missing in item 4. `T` of B2 item 8 is the check
that each read of B42 in the code satisfies these on the fixed input.
The decoded kind and the own keys are part of `≈` (B5, B41 client
fact 4), and `P` is the same in both runs (the claim below). Under
`OP` item 1 the two `%Object.prototype%` have an own property `P` in
both runs or in neither. So `T` holds in both runs or in neither.
`ToPropertyKey` of a Number or a BigInt makes a string. The
allocation premise of LLP 0126 B3 covers it, as B2 item 8 reads it.

**`OP`, matched `%Object.prototype%`.** Take the two runs that a claim
compares and the client realm of each. A realm has its own intrinsics
(fact 7), so this LLP does not assume that the two runs share one
`%Object.prototype%`, or that an intrinsic of one run is SameValue to
an intrinsic of the other. `OP` states two facts for each key `P` that
a declared read looks up on `%Object.prototype%` on the fixed input,
that is, a key that is not an own key of the decoded plain record
that the read reads:

1. **Presence.** For a read of `in` of B41 and of B42: the two `%Object.prototype%` both have an own property `P`,
   or both have none.
2. **Inherited values.** For a read of the row `x.k` of B5: both have
   none, or both have an own data property `P` whose value is a
   built-in function object with the `[[Prototype]]`
   `%Function.prototype%` of its realm and with no `[[IsHTMLDDA]]`
   internal slot (fact 6, B43 correction 3). An accessor property `P` on
   either side does not satisfy item 2, so `x.__proto__` in a host
   with the accessor of 20.1.3.8 is outside the row.

`OP` is about the keys that the code reaches on the fixed input, so it
is vacuous for code whose reads never reach `%Object.prototype%`. A3
and IN keep the `%Object.prototype%` and the `%Function.prototype%` of
each run unmodified in that run, so `OP` does not depend on the
schedule. When the two runs share one realm, item 1 follows from A3,
and item 2 needs only that the one property is such a data property.
`OP` does not name the keys of `%Object.prototype%`: a conforming host
can add properties (fact 7), and the properties of 20.1.3.8 and of
the legacy accessor methods of 20.1.3.9 are normative optional.

**Language facts.** The specification gives these facts:

1. **The member expression.** `MemberExpression [ Expression ]`
   evaluates the base and then `GetValue` of it, and calls
   `EvaluatePropertyAccessWithExpressionKey`. That evaluates the
   expression, applies `GetValue`, and returns a Reference Record with
   the value as its name, with no conversion. `GetValue` of that
   reference applies `ToObject` to the base, which returns an object
   unchanged, then `ToPropertyKey` to the name, and returns
   `base.[[Get]](P, base)`.
2. **The key.** `ToPropertyKey` of a primitive is fact 2 of B41: it
   reads no property and calls no function of the program. Of an
   object it calls `ToPrimitive`, which reads `%Symbol.toPrimitive%`,
   `toString` and `valueOf` and can call them, so B42 admits no object
   key. A symbol is a key unchanged, and B42 admits no symbol key.
3. **The read.** The `[[Get]]` of an ordinary object is
   `OrdinaryGet(O, P, Receiver)`. It takes the own descriptor of `P`.
   For a data descriptor it returns `[[Value]]`. For an accessor it
   calls the getter with the receiver. With no own property it calls
   the `[[Get]]` of the prototype, or returns `undefined` when the
   prototype is `null`. `%Object.prototype%` has the internal methods
   of an ordinary object except `[[SetPrototypeOf]]`, and its
   prototype is `null` (B41 fact 3).
4. **`JSON.parse` and `__proto__`.** With no callable reviver,
   `JSON.parse` returns the result of `ParseJSON` (2025 edition step 4,
   draft with the same test). `ParseJSON` evaluates the text as a
   script. An object literal of it is `OrdinaryObjectCreate` of
   `%Object.prototype%` of the current realm. For each member,
   `PropertyDefinitionEvaluation` sets `isProtoSetter` to `false` in a
   script of `ParseJSON`, so it never calls `[[SetPrototypeOf]]`, and
   it calls `CreateDataPropertyOrThrow`. So a member `"__proto__"`
   defines an own data property. The early error for a duplicate
   `"__proto__"` does not apply in `ParseJSON`. `CreateDataProperty`
   defines a data property that is writable, enumerable and
   configurable.
5. **The writes.** `OrdinarySetWithOwnDescriptor` on an existing
   writable own data property defines only `{[[Value]]: V}`.
   `OrdinaryDelete` removes a configurable own property (B41 fact 6).
6. **Kind tests of a built-in function.** A built-in function object is
   an ordinary object with `[[Call]]`. Its `[[Prototype]]` is
   `%Function.prototype%` unless the specification states otherwise,
   and the `[[Prototype]]` of `%Function.prototype%` is
   `%Object.prototype%`. `typeof` gives `"function"` for an object
   with `[[Call]]` and with no `[[IsHTMLDDA]]` internal slot. That slot
   is normative optional (B.3.6 of the 2025 edition), and `typeof`
   gives `"undefined"` for an object with it. `IsArray` is `false` for an object that is not an
   Array exotic object or a Proxy. `OrdinaryHasInstance(C, O)` walks
   the prototypes of `O` and is `true` only when one is SameValue to
   `C.prototype`.
7. **Realms and host properties.** A realm has its own set of
   intrinsic objects, and each built-in function object has the
   `[[Realm]]` for which it was made. A conforming implementation can
   provide properties that the specification does not describe (B41
   fact 7). `Object.prototype.__proto__` is an accessor property, and
   20.1.3.8 and 20.1.3.9 are marked normative optional and legacy.

The draft states facts 1–7 with renamed variables and the same steps.

**Open comparison.** Take two completed schedules of one input of `D` under `Π`,
`ΠL` or `ΠN`, and code of `PB` with `T`, IN, A3, `WS`, `OP`, and `NC`
of B40 for a key operand whose key the language does not fix. Then
at corresponding positions `x[k]` gives corresponding decoded values
for an own key, and `undefined` in both runs for a missing key.

*Proposed induction.* The proposed induction uses B30 with the
reads of B42 as declared reads. The candidate alignment would put each read at
the same position of the code in both runs, with the same branch tests
and traversal steps. The receivers correspond. The key operands are
evaluated before the read, and they are SameValue (B5, and the claims
of B30 and B34–B42 for an earlier read), so by fact 6 of B30 they are
the same values of the language. So `P` is the same string in both
runs: by F5 of B40 when it is fixed, and otherwise under `NC` (B41
fact 2). By fact 1 the read is `x.[[Get]](P, x)`, and by fact 2 the
conversion runs no code. By B41 client facts 1–4 the two records are
ordinary objects with the prototype `%Object.prototype%` of the
realm of their run, with the same own keys, each a data property,
at the read. Own key: by fact 3 each run returns the `[[Value]]` of
its own data property `P`, with no getter. These are the values of
the field `P` of corresponding records, so they correspond, as the
row `x.k` of B5 states for the literal key `P`. Missing key: by
fact 3 each run calls the `[[Get]]` of its `%Object.prototype%`,
which has no own property `P`, and returns `undefined`, because its
prototype is `null`. By `T` and `OP` item 1 the key is missing in both
runs. No step reads an inherited
property, runs a getter, calls a function of the program or writes a
decoded slot. By `T` no step throws.

**Repair of B5, B27 and B41.** B5, B27 and B41 read an inherited key
as a read of one unmodified `Object.prototype` that is the same in
both runs. A3 keeps the `%Object.prototype%` of each run unmodified,
but the two runs can have two realms, and the language fixes neither
their identity nor all their keys (fact 7). These corrections hold:

- **B41, `in`.** For a key that is not own, `k in x` is `true` in each
  run exactly when the `%Object.prototype%` of that run has an own
  property `P`, data or accessor. `[[HasProperty]]` reads only
  descriptors, so no getter runs (B41 fact 3). Under `OP` item 1 the
  two results are the same boolean. Without `OP` B41 claims `in` only
  for an own key, with `Object.hasOwn` and `Object.keys`.
- **B5, the row `x.k`.** For a key that is not an own field, each run
  reads the `%Object.prototype%` of its realm. Under `OP` both runs
  give `undefined`, or both give a built-in function of their own
  realm by item 2. Two such functions are corresponding intrinsics,
  not SameValue values when the realms differ. By fact 6 and IN,
  `typeof` gives `"function"`, `x === null` and `Array.isArray` give
  `false`, and `instanceof Map`, `Set`, `Blob` and `Date` give `false`
  in both runs: the prototypes of such a function are
  `%Function.prototype%` and `%Object.prototype%`, which are not the
  `prototype` of those constructors. No other row takes the value
  (B27). A key with an accessor on either side, and a key without
  `OP`, is outside the row.
- **B27.** A read at a deleted key is the row `x.k` above. The proposed B27 correction uses this case under `OP` for deleted keys, with the kind tests of the corrected row. It does not claim that the two
  inherited values are the same object.

**Corrections of B41.** These fold the audit of B41:

1. **`__proto__`.** B41 client fact 1 stated that no member sets a
   prototype because LLP 0107 excludes the key `__proto__`. That is
   not the reason. In `ParseJSON` no member sets a prototype for any
   text, and a member `"__proto__"` makes an own data property
   (fact 4). In the plain-record branch the client deletes an own key
   `__proto__` when its walk reaches it, and does not revive its value
   (`Source packages/react-client/src/ReactFlightClient.js:6544@f732f2ad70f3`).
   So no decoded plain record has an own key `__proto__`, in either
   run. LLP 0107 also excludes the key from the input.
2. **The deletions.** The revival deletes two kinds of own key: the key
   `__proto__` and a field that revives to `undefined`
   (`Source packages/react-client/src/ReactFlightClient.js:6551@f732f2ad70f3`).
   The client walks the record with `for…in` and an own check, so it
   reads and deletes only own keys
   (`Source packages/react-client/src/ReactFlightClient.js:6542@f732f2ad70f3`).
   Both runs delete the same keys: the first by its name, the second
   by R-087 (LLP 0159 B21).
3. **Direct facts.** The parse is a direct call of `JSON.parse` with
   no reviver
   (`Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`),
   so the steps of fact 4 make each record, with no
   `InternalizeJSONProperty`. The write back is an assignment
   (`Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`),
   so fact 5 keeps the key, its place and its attributes. The facts
   that no later write adds or deletes a key or sets a prototype are
   B4, `WS` and LLP 0161 B14, as B41 client fact 3 states.
4. **The realm.** B41 language fact 7, its claim, argument and readings
   read the same `%Object.prototype%` in both runs. The repair above
   replaces this with `OP` item 1 for `in`.
5. **B39.** The correction of B38 for large BigInts in B39 stated that
   item 2 gives `undefined` when the key is fixed and canonical, and
   that `T` fails otherwise. After B40 the gate of B39 item 2 is one
   rule: a fixed key with no premise, and every key under `NC`. The
   sentence now reads the gate.

**Readings.** These are the intended consequences and the limits of B42:

- **Keys.** `x[1]`, `x["1"]` and `x[1n]` read the key `"1"`, and
  `x[null]` reads `"null"`. `x[-0]` reads `"0"`. A Number key whose
  text has a choice, such as `2^64`, needs `NC` (B40).
- **R-087.** For a field that the revival deletes, `x[k]` is a
  missing key when `%Object.prototype%` has no property `P`, and it
  gives `undefined` in both runs. B42 does not tell an authored
  `undefined` field from an absent one, and it does not claim the
  authored value.
- **Own keys.** `x[ks[i]]` with a key list `ks` of B41 of the same `x`
  is always an own key: `Object.keys` lists the enumerable own string
  keys, and every own property of a decoded plain record is
  enumerable (B41 client fact 1).
- **Inherited keys.** B42 never reads an inherited property. A read of
  `x[k]` at a key of `%Object.prototype%` fails `T`.
- **B2.** Item 8 adds the receiver, key and own-or-missing check above
  and the string of a key. Items 1–7 do not change: B42 reads no
  global binding, adds no text form and no traversal.
- **B3, `RJ`, `EX` and B4.** A read of B42 is a step of a render. It
  runs no code of the program, makes no registration, and reads and
  writes no chunk field and no decoded slot. So B3, `RJ`, `EX` and B4
  do not change.
- **B6–B8, B16 and B17.** The derivation of B6 has the reads of B42 as
  declared reads and as branch tests of B5, whose congruence is the proposed obligation above. The commit argument of B7 does not read them. The nodes of
  `ΠL` and `ΠN` read `v` only by declared reads. So B8, B16 and B17
  are proposed for inputs of `D` using the reads of B42, under `OP`.

**Carries.** Each identifies the scope of a proposed transfer:

- **Inputs of `D`.** B8, B16 and B17, for `Π`, `ΠL` and `ΠN`. The
  standalone roots `SB` of B14 and `SX` of B15 are in `D`, and are candidates for the
  proposed B42 transfer.
- **The direct carries.** B11–B13 and B18–B20 propose transferring B5 to `SR`, `SRH`,
  `SU`, `SUH`, `SW`, `SWH`, `SJ` and `SJH`, with `≈` of their families.
  B42 uses only that corresponding records have the same own fields
  with corresponding values, which the record row of B5 states for
  each lift that reads B5, B41 client facts 1–3 for the client of each
  run, and `OP`. The key operands are SameValue as in B34. The proposed transfer
  concerns these inputs, under their premises and `OP`. For
  `SRH`, `SUH`, `SWH` and `SJH` the claim is for the container where
  the lift is for the container.
- **The virtual carries.** B21–B29, B31 Part 2 and B32 Part 2 propose B5
  for the container with `≈` of the base input `B`, through the slice
  transfers and the client run of the re-split, and L1–L3 for the
  actual run. The client run of the re-split parses its rows with the
  same client, so B41 client facts 1–3 and correction 1 hold for it.
  It can run in another realm than the actual run, and `OP` compares
  the two realms. No string of a hint model begins with `$` (KH3 of
  LLP 0156 B13), so the hint path writes no decoded slot. The proposed transfer
  concerns `MH`, `MXH`, `MBH`, the classes of B24, `MRFH`,
  `MRLH`, `MRUH`, `MRSH`, `MRKH`, `MRIH` and `MRGH`, for the container
  only, under the premises of those parts and `OP`. B42 does not claim
  that these inputs are in `D`, a replay of the erased run, or any
  host effect of a hint.

**What B42 does not claim.** No result for a receiver that is not a
decoded plain record, for a key operand that is not a literal or a
read scalar, for a key that is neither own nor missing, for a Number
key that the language does not fix without `NC`, or without `OP`. No
claim that two runs share a realm or that their intrinsics are
SameValue, on the keys of `%Object.prototype%`, on an inherited value
of `x[k]`, on property descriptors, or on symbol keys. No claim on a
write, a deletion, a call or an optional form of `x[k]`. B42 adds no
wire form, no tree family, no `use` operand class, no element kind, no
key rule of B2 item 6 and no ruling. It adds `OP` and no other
premise.

**Limits.** Each names its first missing obligation.

- **Inherited values.** `x[k]` at a key of `%Object.prototype%` needs
  `OP` item 2 for that key, and a row of B5 that takes the inherited
  function only in the kind tests, as the corrected row `x.k` does. An
  accessor key needs a argument for its getter, such as the getter of
  20.1.3.8, which returns the prototype, an object that is not a
  decoded value.
- **Other receivers.** An array, a Map, a Set, a Date, a Blob, a binary
  leaf, a result object, a wrapper, a key list, a value list of B43,
  an entry list or a pair of B44 or a chunk needs its own row (B36,
  B38 and B39 for typed arrays). A Proxy runs traps. No decoded record
  is a Proxy.
- **Other keys.** A symbol or an object key, and a key from text,
  arithmetic, a traversal index or another operation, needs a row of
  B5 for that form.
- **Other forms.** A write, `delete`, a call, an optional access,
  `Reflect.get`, destructuring and spread need a row of B5 or a write
  site of `WS`.
- **A client without `NC` or `OP`.** A Number key whose text the
  language does not fix needs a argument that every choice gives the
  same result. Two realms whose `%Object.prototype%` differ at a key
  that the code reaches need a argument for each side.
- **The other limits.** As in the limits of B30–B41.

### B43: Values of an ordered record

Prose-only. B5 up to B42 declares the values of a record only by a
read of one field: the row `x.k` of B5 with a literal key, and `x[k]`
of B42 with a computed key. B41 lists `Object.values` in its limits.
This section adds the read `vs = Object.values(x)` on an ordered
record `x` of B41, with the reads `vs.length` and `vs[i]` of the
value list `vs` that it returns. The source explanation describes their proposed congruence for inputs of `D`, with the premises of B1–B4, and states where the
earlier lifts carry them. It folds the audit of B42. For the language
facts it reads the ECMAScript specification: the 2025 edition and the
current draft, which state these steps with the same results. B43
adds no input, no wire form, no tree family, no `use` operand class,
no element kind, no key rule of B2 item 6 and no premise. No model
result is a premise. No model run checks the reads.

**The admitted reads.** A read of B43 is one of these, in code of
`PB`:

1. **Own values.** `vs = Object.values(x)`, with an ordered record `x`
   of B41. A decoded plain record that is not an ordered record is not
   a receiver, and neither is a value of the kinds that B41 excludes,
   such as an array, a Map, a Set, a Date, a binary leaf, a result
   object, a wrapper, a key list of B41, a value list or a chunk.
2. **The value list.** `vs.length`, and `vs[i]` with a list index `i`
   of B41 item 4 less than `vs.length`, on a value list `vs` of
   item 1. A traversal of B2 item 6 goes over `vs` by index from `0`
   to `vs.length - 1`, as over a key list of B41. B46 also admits
   `vs[x]` with its computed-index guard.

Code reads the global `Object` by that name and the method by the
name `values` on it, and calls it with exactly the argument `x`. There
is no optional access or call, no `call`, `apply` or `bind`, and no
method that code keeps in a binding.

**Uses of the results.**

- **The value list.** `vs` is a new Array of the client realm, not a
  decoded value, and it is not part of `≈`. Code uses it only as the
  receiver of item 2 and in a traversal by index. It is not text, a
  child, a `use` operand, a lookup argument, a comparison operand, a
  key operand or a receiver of another read, and the row of B5 for a
  dense array does not read it. Code does not call a method of it,
  such as `map`, `forEach`, `find`, `includes` or `indexOf`, and does
  not iterate, spread or destructure it, test its identity or write
  to it. The key of each element that a traversal produces is still
  the index or a literal (B2 item 6), not an element of `vs`.
- **`vs.length`.** It is a Number and a read scalar of B30 item 2, as
  `ks.length` of B41 is. So it goes only where a read scalar goes.
- **`vs[i]`.** It is the value of the own field of `x` at the place
  `i` of the own-key order: with `ks = Object.keys(x)`, the value of
  the field `ks[i]` (the readings below). It goes where the result of
  the row `x.k` of B5 with that literal key goes, by the rows of B5
  and B30–B43 for its kind, and nowhere else. A scalar is a read
  scalar of B30 item 2 with the uses of that field read. B43 gives no
  other use to `undefined`, and it does not claim that an element is
  `undefined` (B44 correction 5). An object is a decoded value:
  a receiver of the rows of B5 for its kind, and not a key operand. A
  chunk is an operand of `use` only when it is an admitted chunk at a
  position that the field read `x.k` reaches (B2 item 5). So B43 adds
  no `use` operand class and no identity test: B5 declares no identity
  test between decoded objects or chunks, and an element of `vs` takes
  none.

**`T`.** On the decoded values of the input, the receiver of item 1 is
an ordered record, and each index of item 2 is a nonnegative integer
below `vs.length` (B41 item 4). The decoded kind and the own keys are
part of `≈` (B5, B41 client fact 4), the length of `vs` is the same in
both runs by the claim, and the value of a list index is the same in
both runs. So `T` holds in both runs or in neither. `T` of B2 item 8
is the check that each read of B43 in the code has such a receiver and
index on the fixed input. `Object.values` makes an Array. The
allocation premise of LLP 0126 B3 covers it, as B2 item 8 reads it.

**The client record.** B41 client facts 1–4 hold for each ordered
record in each run. It is an ordinary object with the
`%Object.prototype%` of its client realm. Its own properties are
enumerable and configurable data properties with string keys. The
revival walks its own keys with `for…in` and an own check, and keeps
or deletes each key in place
(`Source packages/react-client/src/ReactFlightClient.js:6542@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:6551@f732f2ad70f3`).
From the parse to the sample its own keys, their order, their
attributes and its prototype do not change. B4 adds that no slot of a
settled decoded object changes, so the value of each field does not
change from the step that settles its chunk to the sample. The
accessor that the client can define on a decoded parent is made only
in development (B4). So in the production build that this LLP reads,
each own property of a record is a data property, with no getter.

**Language facts.** The specification gives these facts:

1. **`Object.values`.** `Object.values(O)` applies `ToObject` to `O`,
   which returns an object unchanged, and returns
   `CreateArrayFromList` of `EnumerableOwnProperties(O, value)`.
2. **The order and the values.** `EnumerableOwnProperties(O, kind)`
   takes the list of `O.[[OwnPropertyKeys]]()`, which is
   `OrdinaryOwnPropertyKeys` for an ordinary object (B41 fact 5). For
   each string key, in that order, it takes
   `O.[[GetOwnProperty]](key)`. When that is a descriptor with
   `[[Enumerable]]` true, it appends the key for the kind `key`, and
   `Get(O, key)` for the kind `value`. It appends nothing for a
   symbol, for a key with no own property or for a key that is not
   enumerable. `Object.keys` is the kind `key` (B41 fact 5). So
   `Object.keys` and `Object.values` take the same keys in the same
   order.
3. **The read of a value.** `Get(O, P)` returns `O.[[Get]](P, O)`. For
   an ordinary object that is `OrdinaryGet`, which returns the
   `[[Value]]` of an own data descriptor and calls no getter
   (B42 fact 3). It reads no prototype for an own key.
4. **The new list.** `CreateArrayFromList` calls `ArrayCreate(0)`,
   which makes a new Array exotic object with the `[[Prototype]]`
   `%Array.prototype%` and an own data property `length` that is
   writable, not enumerable and not configurable. Then it defines an
   own data element at each index `n` from `0`, in the order of the
   list, with `CreateDataPropertyOrThrow`. The `[[DefineOwnProperty]]`
   of an Array sets `length` to `n + 1` for each new index `n`. So the
   result has a `length` equal to the number of elements and an own
   data element at each index below it. Each call makes a new object.
5. **The reads of the list.** An Array uses the ordinary internal
   methods except `[[DefineOwnProperty]]`. So `vs.length` returns the
   value of its own data property, and `vs[i]` with an index below the
   `length` returns the own element, with no prototype read. The key
   of a list index is made after `T` checks that its value is a
   nonnegative integer below the `length`, so it is the decimal digits
   of that integer with no sign, which the language fixes (F3 of B40,
   B41 item 4).

The draft states facts 1–5 with renamed variables and the same steps.

**Open comparison.** Take two completed schedules of one input of `D` under `Π`,
`ΠL` or `ΠN`, and code of `PB` with `T`, SG with `Object`, IN, A3 and
`WS`, and `NC` of B40 for a Number literal index of item 2 whose
value the language does not fix. The comparison would require that at corresponding positions
`Object.values(x)` gives lists
of the same length, `vs.length` gives the same Number, and `vs[i]`
gives corresponding decoded values: the values of the field at the
place `i` of the own-key order of corresponding records. No read of
B43 reaches `%Object.prototype%`, so the claim needs no `OP`. A
traversal index and a Number literal index whose value the language
fixes need no `NC`.

*Proposed induction.* The proposed induction uses B30 with the
reads of B43 as declared reads. The candidate alignment would put each read at
the same position of the code in both runs, with the same branch tests
and traversal steps. The receivers are corresponding ordered records.
By B41 client facts 3 and 4 they have the same own keys in the same
order at the read, and by client fact 1 each own property is an
enumerable data property with a string key. So by facts 1 and 2 both
runs take the same keys in the same order and append one value for
each. By fact 3 and the client record above, each value is the
`[[Value]]` of an own data property, with no getter and no prototype
read. The values of the field at one key correspond in the two runs,
as the record row of B5 states for `x.k` with that literal key. The proposed congruence would therefore match length and elements in order. By fact 4 each `vs` is a new Array that holds exactly these
elements. No step writes it: the client has no reference to it, the
renderer writes no value (B2 item 3), and the uses above admit no
write. The value of a list index is the same in both runs (B41
item 4), and by `T` it is a nonnegative integer below the length.
Fact 5 is the case for the proposed match on length and elements without a prototype read.
Under SG and IN, `Object` is the built-in, and its property `values`
is the built-in function. By `T` no step throws: `ToObject` returns its
object, the steps of facts 2 and 3 return normally on an ordinary
object whose own properties are data properties, and
`CreateArrayFromList` cannot fail. No step reads an inherited
property, runs a getter or calls a function of the program, and no
step writes a decoded slot.

**Readings.** These are the intended consequences and the limits of B43:

- **Values and keys.** In one run, take `ks = Object.keys(x)` and
  `vs = Object.values(x)` on the same ordered record. Then `ks.length`
  and `vs.length` are the same Number, and for each `i` below it
  `vs[i]` is SameValue to `x[ks[i]]` of B42 and to `x.k` with the
  literal key `ks[i]`. Facts 2 and 3 take the same keys in the same
  order, and no own key and no field value changes from the settled
  parse to the sample (B41 client fact 3, B4). So `vs[i]` gives no
  value that B41, B42 and the row `x.k` do not give, and it needs no
  key operand.
- **R-087.** The list holds the values of the fields of the decoded
  record. A field that the revival deletes is not in it, in either
  run, and the length counts the decoded fields, not the authored
  fields. B43 does not tell an authored `undefined` field from an
  absent one, and it does not claim the authored value.
- **Order.** The values are in the order of `Object.keys`: the values
  at the array index keys first, in ascending order of the keys, then
  the others in the order of the creation of their keys. For an
  ordered record that order is the same in both runs (B41).
- **Fresh lists.** Each call makes a new Array, so two calls in one
  run, and the calls of two runs, give lists that are not SameValue.
  B43 claims no identity of a list, and the code tests none. A list
  does not change after its creation, so each read of item 2 gives the
  same result at each step of a render.
- **Finite traversals.** `vs.length` is the number of the enumerable
  own string keys of the record. That number is finite and the same
  in both runs, so a traversal over `vs` has the same finite number of
  steps in both runs.
- **No inherited read.** `ToObject`, `[[OwnPropertyKeys]]`,
  `[[GetOwnProperty]]` and `OrdinaryGet` at an own key read no
  prototype, and under `T` item 2 reads only own properties of `vs`.
  So B43 reads no property of `%Object.prototype%` or
  `%Array.prototype%`, and needs no `OP`.
- **B2.** Item 3: SG reads `Object` also for `Object.values`, and IN
  keeps its property `values`. Item 6: a traversal can go over a value
  list. Item 8 adds the receiver and index checks above and the value
  list. Items 1, 2, 4, 5 and 7 do not change: an element of a value
  list is text, a child or a `use` operand only where the field read
  `x.k` is.
- **B3, `RJ`, `EX` and B4.** A read of B43 is a step of a render. It
  runs no code of the program, makes no registration, and reads and
  writes no chunk field and no decoded slot. So B3, `RJ`, `EX` and B4
  do not change.
- **B6–B8, B16 and B17.** The derivation of B6 has the reads of B43 as
  declared reads and as branch tests of B5, whose congruence is the proposed obligation above. The commit argument of B7 does not read them. The nodes of
  `ΠL` and `ΠN` read `v` only by declared reads. So B8, B16 and B17
  are proposed for inputs of `D` using the reads of B43.

**Carries.** Each identifies the scope of a proposed transfer:

- **Inputs of `D`.** B8, B16 and B17, for `Π`, `ΠL` and `ΠN`. The
  standalone roots `SB` of B14 and `SX` of B15 are in `D`, and are candidates for the
  proposed B43 transfer.
- **The direct carries.** B11–B13 and B18–B20 propose transferring B5 to `SR`, `SRH`,
  `SU`, `SUH`, `SW`, `SWH`, `SJ` and `SJH`, with `≈` of their families.
  B43 uses only that corresponding ordered records have the same own
  fields in the same order with corresponding values, B41 client
  facts 1–3 for the client of each run, and SG with `Object` and IN.
  The lifts propose matching the order only for the root `v` of B11 and the record
  `o` of B13 step 7, and the record row of B5 gives the values. The proposed transfer
  concerns these records only, under the premises of these
  inputs and SG with `Object`, with `NC` for a Number literal index
  that the language does not fix. For `SRH`, `SUH`, `SWH` and `SJH`
  the claim is for the container where the lift is for the container.
- **The virtual carries.** B21–B29, B31 Part 2 and B32 Part 2 propose B5
  for the container with `≈` of the base input `B`, through the slice
  transfers and the client run of the re-split, and L1–L3 for the
  actual run. The client run of the re-split parses its rows with the
  same client, so the proposed comparison uses B41 client facts 1–3 for it. No string of a
  hint model begins with `$` (KH3 of LLP 0156 B13), so the hint path
  writes no decoded slot. The proposed extension concerns the records of the
  trees of `MRFH`, `MRLH`, `MRUH`, `MRSH`, `MRKH`, `MRIH` and `MRGH`,
  whose order LLP 0156 B16–B22 carry from LLP 0159 B19–B25, for the
  container only, under the premises of those parts and SG with
  `Object`, with `NC` for a Number literal index that the language
  does not fix. B43 does not claim that these inputs are in `D`, a
  replay of the erased run, or any host effect of a hint.

**Corrections of B42.** These fold the audit of B42:

1. **The gate of B39 in B36 and B38.** After B40 the gate of B39 item 2
   is one rule: a fixed key with no premise, and every key under `NC`.
   Three older sentences named only a fixed canonical key that misses:
   in B36, in the reading "Values that are not indices" of B38 and in
   "What B38 does not claim". They now read the gate. That reading of
   B38 also stated that every other key reads the prototype chain.
   That holds for a key that is not canonical. It does not follow for
   a key that is not fixed: B38 and B39 do not claim whether such a
   key gives an element, `undefined` or a read of the prototype chain,
   and without `NC` the key is outside. The reading and the list of
   B10 now name the prototype chain only for a key that is not
   canonical.
2. **An `undefined` key operand.** B42 gave the `undefined` of a
   missing key the uses of B27, and let a scalar result be a key
   operand. Both hold: `undefined` is a read scalar of B30 item 2, as
   the row `x.k` already gives it. As a key operand of B41 or B42 it
   gives the key `"undefined"`, which the language fixes (B41 fact 2),
   and a read of B42 with that key is admitted only when the key is
   own or missing, as for every key. It is never text. The uses in B42
   now state this.
3. **`[[IsHTMLDDA]]`.** An object with an `[[IsHTMLDDA]]` internal
   slot gives `"undefined"` for `typeof`, `false` for `ToBoolean`, and
   `true` for `==` with `null` or `undefined`. A host can define such
   objects (B.3.6 of the 2025 edition, and a normative optional step
   of `typeof` and `IsLooselyEqual` in the draft). B42 fact 6 stated
   that `typeof` gives `"function"` for an object with `[[Call]]`,
   which is exact only without that slot. `OP` item 2 now requires a
   built-in function with no `[[IsHTMLDDA]]` internal slot, and fact 6
   states the condition.
4. **Decoder citations.** B41 client fact 2 and B42 correction 2
   cited the start of `reviveModel` for the walk over the own keys of
   a record. The walk is the `for…in` with the own check of the
   plain-record branch, now indexed
   (`Source packages/react-client/src/ReactFlightClient.js:6542@f732f2ad70f3`).
   These texts now cite it.
5. **`OP` in the matrix.** The coverage matrix stated item 2 of `OP`
   as "both have a built-in function", and the prototype of a record
   as `Object.prototype`. It now states an own data property whose
   value is a built-in function with the `[[Prototype]]`
   `%Function.prototype%` of its realm and no `[[IsHTMLDDA]]` slot,
   with an accessor on either side outside, and the
   `%Object.prototype%` of the client realm of each run.

**What B43 does not claim.** No result for a receiver that is not an
ordered record, for an index that is not less than the length, or for
an index that is not a list index of B41 item 4, or for a Number
literal index that the language does not fix without `NC`. No claim
on the
identity of a value list, on a method, an iteration, a spread or a
write of it, on the authored value of a deleted field, or on the
values of a record whose own-key order is not in the observation. B43
adds no wire form, no tree family, no `use` operand class, no element
kind, no key rule of B2 item 6, no premise and no ruling. It reads SG
with `Object` and IN for the method `values`.

**Limits.** Each names its first missing obligation.

- **Other records.** `Object.values` of a record that is not an
  ordered record needs the order of its own keys in the observation of
  its family.
- **Other forms.** B44 adds `Object.entries`, and B45 adds
  `Object.getOwnPropertyNames` and `Reflect.ownKeys` of an ordered
  record. `for…in`, `Object.getOwnPropertyDescriptor`, spread and
  serialization each need a row of B5.
- **Other receivers.** An array, a collection, a Date, a binary leaf,
  a result object, a wrapper, a key list, a value list, an entry list,
  a pair or a chunk needs its own row (B5, LLP 0157 B7). A Proxy runs
  traps. No decoded record is a Proxy.
- **The list as a value.** A method, an iteration, a spread or a
  destructuring of a value list reads properties of
  `%Array.prototype%` and calls its functions, and needs a row of B5
  for that form. An identity test or a write of the list needs a row
  of B5.
- **The other limits.** As in the limits of B30–B42.

### B44: Entries of an ordered record

Prose-only. B41 gives the keys of an ordered record as a list, and B43
gives its values as a list. B43 lists `Object.entries` in its limits.
This section adds the read `es = Object.entries(x)` on an ordered
record `x` of B41, with the reads `es.length` and `es[i]` of the
entry list `es` that it returns, and the reads `p[0]` and `p[1]` of
each pair `p` of that list. The source explanation describes their proposed congruence for inputs of `D`, with the premises of B1–B4, and states where the
earlier lifts carry them. It folds the audit of B43. For the language
facts it reads the ECMAScript specification: the 2025 edition and the
current draft, which state these steps with the same results. B44
adds no input, no wire form, no tree family, no `use` operand class,
no element kind, no key rule of B2 item 6 and no premise. No model
result is a premise. No model run checks the reads.

**The admitted reads.** A read of B44 is one of these, in code of
`PB`:

1. **Own entries.** `es = Object.entries(x)`, with an ordered record
   `x` of B41. A decoded plain record that is not an ordered record is
   not a receiver, and neither is a value of the kinds that B41
   excludes, such as an array, a Map, a Set, a Date, a binary leaf, a
   result object, a wrapper, a key list of B41, a value list of B43,
   an entry list, a pair or a chunk.
2. **The entry list.** `es.length`, and `es[i]` with a list index `i`
   of B41 item 4 below `es.length`, on an entry list `es` of item 1.
   B46 also admits `es[x]` with its computed-index guard. A traversal
   of B2 item 6 goes over `es` by index from `0` to `es.length - 1`,
   as over a key list of B41.
3. **The pair.** `p[0]` and `p[1]`, on a pair `p` from `es[i]` of
   item 2 or `es[x]` of B46, with exactly the decimal literal `0` or
   `1` as the index. `p` is that selected pair itself, as in
   `es[i][0]` or `es[x][0]`, or a
   binding that holds it.

Code reads the global `Object` by that name and the method by the
name `entries` on it, and calls it with exactly the argument `x`.
There is no optional access or call, no `call`, `apply` or `bind`,
and no method that code keeps in a binding.

**Uses of the results.**

- **The entry list and the pairs.** `es` and each pair are new Arrays
  of the client realm, not decoded values, and they are not part of
  `≈`. Code uses `es` only as the receiver of item 2 and in a
  traversal by index, and a pair only as the receiver of item 3. They
  are not text, a child, a `use` operand, a lookup argument, a
  comparison operand, a key operand, an operand of a kind test or a
  receiver of another read. The row of B5 for a dense array does not
  read them. Code does not read `p.length` or another index of a pair.
  Code does not call a method of them, such as `map`, `forEach`,
  `find`, `includes` or `indexOf`, and does not iterate, spread or
  destructure them, test their identity or write to them. An array
  destructuring such as `const [k, v] = p` or `for (const [k, v] of
  es)` calls the iterator of `%Array.prototype%`, so it is not
  admitted. The key of each element that a traversal produces is
  still the index or a literal (B2 item 6), not an element of `es`.
- **`es.length`.** It is a Number and a read scalar of B30 item 2, as
  `ks.length` of B41 is. So it goes only where a read scalar goes.
- **`p[0]`.** It is a string: the own key of `x` at the place `i` of
  the own-key order, which is `ks[i]` of B41 with `ks = Object.keys(x)`
  (the readings below). It is a read scalar of B30 item 2 and a key
  operand of B41, as `ks[i]` is, and it goes only where `ks[i]` goes.
- **`p[1]`.** It is the value of that own field, which is `vs[i]` of
  B43. It goes only where `vs[i]` goes: where the result of the row
  `x.k` of B5 with that literal key goes, by the rows of B5 and
  B30–B44 for its kind. A chunk is an operand of `use` only when it is
  an admitted chunk at a position that the field read `x.k` reaches
  (B2 item 5). So B44 adds no `use` operand class and no identity test.

**`T`.** On the decoded values of the input, the receiver of item 1 is
an ordered record, and each index of item 2 is a nonnegative integer
below `es.length` (B41 item 4). The index of item 3 is `0` or `1`, and
each pair has the length 2 (fact 3), so item 3 needs no other check. The
decoded kind and the own keys are part of `≈` (B5, B41 client fact
4), the length of `es` is the same in both runs by the claim, and the
value of a list index is the same in both runs (B41 item 4). So `T`
holds in both runs or in neither. `T` of B2 item 8 is the check that
each read of B44 in the code has such a receiver and index on the
fixed input. `Object.entries` makes an Array for the list and one for
each pair. The allocation premise of LLP 0126 B3 covers them, as B2
item 8 reads it.

**The client record.** The client record of B43 holds for each
ordered record in each run: B41 client facts 1–4, own enumerable data
properties with string keys, no getter in the production build, and
no change of its own keys, their order, their attributes, its
prototype or the value of a field from the settled parse to the
sample (B4).

**Language facts.** The specification gives these facts:

1. **`Object.entries`.** `Object.entries(O)` applies `ToObject` to
   `O`, which returns an object unchanged, and returns
   `CreateArrayFromList` of `EnumerableOwnProperties(O, key+value)`.
2. **The order and the pairs.** `EnumerableOwnProperties` takes the
   keys of `O.[[OwnPropertyKeys]]()` in order, and keeps each string
   key with an own enumerable descriptor, as for the kinds `key` and
   `value` (B43 fact 2). For the kind `key+value` it takes
   `Get(O, key)` and appends `CreateArrayFromList(« key, value »)`. So
   `Object.keys`, `Object.values` and `Object.entries` take the same
   keys in the same order, and each entry holds the key and the value
   that the other two give at its place.
3. **The new lists.** `CreateArrayFromList` makes a new Array with the
   `[[Prototype]]` `%Array.prototype%` and an own data element at
   each index below its `length` (B43 fact 4). So each call of
   `Object.entries` makes a new entry list and a new pair for each
   entry. A pair has the `length` 2, the key as its own element `"0"`
   and the value as its own element `"1"`.
4. **The reads of the lists.** As B43 fact 5, `es.length` returns the
   value of its own data property, and `es[i]` with an index below the
   `length` returns the own element, with no prototype read. The
   literals `0` and `1` have one significant digit, so their values
   are fixed (F1 of B40). Their keys `"0"` and `"1"` are fixed (F3),
   and they are own elements of each pair. So `p[0]` and `p[1]` read
   no prototype.
5. **The order of evaluation.** `es[i]` evaluates `i` and takes its
   value with `GetValue`. `GetValue` of the property reference applies
   `ToPropertyKey` to the value and then calls `[[Get]]`. So the value
   is fixed before its key is made.

The draft states facts 1–5 with renamed variables and the same steps.

**Open comparison.** Take two completed schedules of one input of `D` under `Π`,
`ΠL` or `ΠN`, and code of `PB` with `T`, SG with `Object`, IN, A3 and
`WS`, and `NC` of B40 for a Number literal index of item 2 whose value
the language does not fix. The comparison would require that at corresponding positions
`Object.entries(x)` gives lists of the same length, `es.length` gives
the same Number, `p[0]` of the pair at the place `i` gives the same
string, and `p[1]` gives corresponding decoded values: the key and the
value of the field at the place `i` of the own-key order of
corresponding records. No read of B44 reaches `%Object.prototype%` or
`%Array.prototype%`, so the claim needs no `OP`. A traversal index,
the pair indices and a Number literal index whose value the language
fixes need no `NC`.

*Proposed induction.* The proposed induction uses B30 with the
reads of B44 as declared reads. The candidate alignment would put each read at
the same position of the code in both runs, with the same branch tests
and traversal steps. The receivers are corresponding ordered records,
with the same own keys in the same order at the read (B41 client
facts 3 and 4), each an enumerable data property with a string key
(client fact 1). So by facts 1 and 2 both runs take the same keys in
the same order and append one pair for each. By B43 fact 3 and the
client record, each value is the `[[Value]]` of an own data property,
with no getter and no prototype read. The keys are the same strings,
and the values of the field at one key correspond, as the record row
of B5 states for `x.k` with that literal key. The proposed congruence would match length, keys and corresponding values at paired positions. By fact 3 `es` and each pair are new Arrays that
hold exactly these elements. No step writes them: the client has no
reference to them, the renderer writes no value (B2 item 3), and the
uses above admit no write. The value of a list index is the same in
both runs (B41 item 4), and by `T` it is a nonnegative integer below
the length before `ToPropertyKey` makes its key (fact 5). So its key
is the decimal digits of that integer, which F3 fixes, and by fact 4
item 2 reads the same length and corresponding pairs, and item 3 reads
the same key and corresponding values, each with no prototype read.
Under SG and IN, `Object` is the built-in, and its property `entries`
is the built-in function. By `T` no step throws: `ToObject` returns
its object, the steps of fact 2 and B43 fact 3 return normally on an
ordinary object whose own properties are data properties, and
`CreateArrayFromList` cannot fail. No step reads an inherited
property, runs a getter or calls a function of the program, and no
step writes a decoded slot.

**Readings.** These are the intended consequences and the limits of B44:

- **Keys, values and entries.** In one run, take `ks = Object.keys(x)`,
  `vs = Object.values(x)` and `es = Object.entries(x)` on the same
  ordered record. Then the three lengths are the same Number, and for
  each `i` below it `es[i][0]` is the string `ks[i]`, and `es[i][1]` is
  SameValue to `vs[i]`, to `x[ks[i]]` of B42 and to `x.k` with the
  literal key `ks[i]`. Fact 2 takes the same keys in the same order,
  and no own key and no field value changes from the settled parse to
  the sample (B41 client fact 3, B4). So B44 gives no key or value
  that B41, B42, B43 and the row `x.k` do not give.
- **R-087.** The list holds the pairs of the fields of the decoded
  record. A field that the revival deletes has no pair, in either run,
  and the length counts the decoded fields, not the authored fields.
  B44 does not tell an authored `undefined` field from an absent one,
  and it does not claim the authored value.
- **Order.** The pairs are in the order of `Object.keys` (B43,
  "Order"). For an ordered record that order is the same in both runs
  (B41).
- **Fresh lists.** Each call makes a new entry list and new pairs, so
  two calls in one run, and the calls of two runs, give lists and
  pairs that are not SameValue. Two reads of `es[i]` in one run give
  the same pair, but B44 claims no identity, and the code tests none.
  A list and a pair do not change after their creation, so each read
  of items 2 and 3 gives the same result at each step of a render.
- **Finite traversals.** `es.length` is the number of the enumerable
  own string keys of the record. That number is finite and the same in
  both runs, so a traversal over `es` has the same finite number of
  steps in both runs.
- **No inherited read.** `ToObject`, `[[OwnPropertyKeys]]`,
  `[[GetOwnProperty]]` and `OrdinaryGet` at an own key read no
  prototype, item 2 reads only own elements of `es` under `T`, and
  item 3 reads only the own elements `"0"` and `"1"` of a pair. So B44
  reads no property of `%Object.prototype%` or `%Array.prototype%`,
  runs no getter and needs no `OP`.
- **B2.** Item 3: SG reads `Object` also for `Object.entries`, and IN
  keeps its property `entries`. Item 6: a traversal can go over an
  entry list. Item 8 adds the receiver and index checks above, the
  entry list and the pairs. Items 1, 2, 4, 5 and 7 do not change: the
  key of a pair is text only as a string from a declared read, as
  `ks[i]` is, and the value of a pair is text, a child or a `use`
  operand only where the field read `x.k` is.
- **B3, `RJ`, `EX` and B4.** A read of B44 is a step of a render. It
  runs no code of the program, makes no registration, and reads and
  writes no chunk field and no decoded slot. So B3, `RJ`, `EX` and B4
  do not change.
- **B6–B8, B16 and B17.** The derivation of B6 has the reads of B44 as
  declared reads and as branch tests of B5, whose congruence is the proposed obligation above. The commit argument of B7 does not read them. The nodes of
  `ΠL` and `ΠN` read `v` only by declared reads. So B8, B16 and B17
  are proposed for inputs of `D` using the reads of B44.

**Carries.** Each identifies the scope of a proposed transfer:

- **Inputs of `D`.** B8, B16 and B17, for `Π`, `ΠL` and `ΠN`. The
  standalone roots `SB` of B14 and `SX` of B15 are in `D`, and are candidates for the
  proposed B44 transfer.
- **The direct carries.** B11–B13 and B18–B20 propose transferring B5 to `SR`, `SRH`,
  `SU`, `SUH`, `SW`, `SWH`, `SJ` and `SJH`, with `≈` of their families.
  B44 uses only that corresponding ordered records have the same own
  fields in the same order with corresponding values, B41 client
  facts 1–3 for the client of each run, and SG with `Object` and IN.
  The lifts propose matching the order only for the root `v` of B11 and the record
  `o` of B13 step 7, and the record row of B5 gives the values. The proposed transfer
  concerns these records only, under the premises of these
  inputs and SG with `Object`, with `NC` for a Number literal index
  that the language does not fix. For `SRH`, `SUH`, `SWH` and `SJH`
  the claim is for the container where the lift is for the container.
- **The virtual carries.** B21–B29, B31 Part 2 and B32 Part 2 propose B5
  for the container with `≈` of the base input `B`, through the slice
  transfers and the client run of the re-split, and L1–L3 for the
  actual run. The client run of the re-split parses its rows with the
  same client, so the proposed comparison uses B41 client facts 1–3 for it, and `NC` covers it
  (B40). No string of a hint model begins with `$` (KH3 of LLP 0156
  B13), so the hint path writes no decoded slot. The proposed extension concerns
  the records of the trees of `MRFH`, `MRLH`, `MRUH`, `MRSH`, `MRKH`,
  `MRIH` and `MRGH`, whose order LLP 0156 B16–B22 carry from LLP 0159
  B19–B25, for the container only, under the premises of those parts
  and SG with `Object`, with `NC` for a Number literal index that the
  language does not fix. B44 does not claim that these inputs are in
  `D`, a replay of the erased run, or any host effect of a hint.

**Corrections of B43.** These fold the audit of B43:

1. **List indices.** B41 item 4 and B43 item 2 admitted `ks[i]` and
   `vs[i]` with "a literal or traversal index" below the length, and
   B43 fact 5 called the key of each such index fixed. A traversal
   index is an integer below `2^53`, so its key is fixed (F3). A
   decimal Number literal with more than 20 significant digits has a
   choice of `RoundMVResult` (B40 fact 4). The literal
   `0.9999999999999999444888487687421729788184166` is `1 − 2^−53` or 1
   (B40). On a list with a length of 2 or more, both are below the
   length. The first is not an integer, so its key is not an array
   index, and `[[Get]]` reads `%Array.prototype%`. The second reads
   the own element at 1. B41 item 4 now defines a **list index**: a
   traversal index, or a Number literal whose value is fixed by F1, or
   under `NC` any Number literal. `T` checks that its value is a
   nonnegative integer below the length before `ToPropertyKey` makes
   the key, so the key is fixed by F3 and is an own element. A BigInt
   literal and a string literal are not list indices. B41 item 4, B43
   item 2, fact 5, the `T` of B41 and B43, B2 item 8, their claims,
   the rows of B5, the intro, the Boundary contract and the matrix now
   state it. `NC` is a premise only for a Number literal index whose
   value the language does not fix. B43 needs no `OP` for any read,
   and it needs `NC` only for such an index. The other index forms do
   not claim that a literal index needs no `NC`: a numeric literal key
   of the row `x.k` of B5 and a numeric literal index of B36 item 3
   have their values by F1 or under `NC` (B40), `T` checks an index of
   B36 in bounds, and a traversal index is fixed. B45 correction 1
   states the index of the row of B5 for a dense array.
2. **The spelling of the prototype.** The matrix named the prototype
   of the inherited reads of B41 and B42 and of the row of B27 as
   `Object.prototype`, and so did the heading of `OP` in B42 and the
   guarantee of B41 in the Boundary contract. They now write the
   intrinsic `%Object.prototype%`, as the rest of B41–B43 does.
3. **B38.** Three long lines of B38 are wrapped. The text is the same.
4. **The list of B10.** The list of B10 joined two kinds of element
   keys of B38 and B39 in one item: keys that are not canonical, whose
   `[[Get]]` reads the prototype chain, and keys that are not fixed,
   for which B38 and B39 make no claim without `NC`. The list now
   names them as two items.
5. **An `undefined` element.** B43 gave an element `vs[i]` the uses of
   `undefined` (B27). The revival deletes each field that revives to
   `undefined` (R-087), so this use can be vacuous. The uses of B43
   now give an element only the uses of the field read `x.k` at its
   key, with no claim that an element is `undefined`.

**What B44 does not claim.** No result for a receiver that is not an
ordered record, for an index of the entry list that is not a list
index below the length, or for an index of a pair other than the
literals `0` and `1`. No claim on `p.length`, on the identity of a
list or a pair, on a method, an iteration, a spread, a destructuring
or a write of them, on the authored value of a deleted field, or on
the entries of a record whose own-key order is not in the observation.
B44 adds no wire form, no tree family, no `use` operand class, no
element kind, no key rule of B2 item 6, no premise and no ruling. It
reads SG with `Object` and IN for the method `entries`.

**Limits.** Each names its first missing obligation.

- **Other records.** `Object.entries` of a record that is not an
  ordered record needs the order of its own keys in the observation of
  its family.
- **Other forms.** B45 adds `Object.getOwnPropertyNames` and
  `Reflect.ownKeys` of an ordered record. `for…in`,
  `Object.getOwnPropertyDescriptor`, `Object.fromEntries`, spread and
  serialization each need a row of B5.
- **Other receivers.** An array, a collection, a Date, a binary leaf,
  a result object, a wrapper, a key list, a value list, an entry list,
  a pair or a chunk needs its own row (B5, LLP 0157 B7). A Proxy runs
  traps. No decoded record is a Proxy.
- **The lists as values.** A method, an iteration, a spread or a
  destructuring of an entry list or a pair reads properties of
  `%Array.prototype%` and calls its functions, and needs a row of B5
  for that form. An identity test, a write or a new use of a list or
  a pair needs a row of B5.
- **The other limits.** As in the limits of B30–B43.

### B45: Own-key reflection of an ordered record, and the index of a dense array

Prose-only. B41 gives the own keys of an ordered record by
`Object.keys`, and the limits of B41, B43 and B44 list
`Object.getOwnPropertyNames` and `Reflect.ownKeys`. This section adds
the reads `Object.getOwnPropertyNames(x)` and `Reflect.ownKeys(x)` on
an ordered record `x` of B41, with the reads of the list that each
returns. The prose argument explains the proposed extension of their congruence to every input of
`D`, with the
premises of B1–B4, and states where the earlier lifts carry them. It
adds the global `Reflect` to SG of B2 item 3. It corrects the row of
B5 for a dense array, and it folds the audit of B44. For the language
facts it reads the ECMAScript specification: the 2025 edition and the
current draft, which state these steps with the same results. B45
adds no input, no wire form, no tree family, no `use` operand class,
no element kind and no key rule of B2 item 6. No model result is a
premise. No model run checks the reads.

**The admitted reads.** A read of B45 is one of these, in code of
`PB`:

1. **Own property names.** `ns = Object.getOwnPropertyNames(x)`, with
   an ordered record `x` of B41.
2. **Own keys by reflection.** `ns = Reflect.ownKeys(x)`, with an
   ordered record `x` of B41.
3. **The list.** `ns.length`, and `ns[i]` with a list index `i` of B41
   item 4 below `ns.length`, on a list `ns` of item 1 or 2. B46 also
   admits `ns[x]` with its computed-index guard. B41 item 4
   calls such a list a key list. A traversal of B2 item 6 goes over it
   by index from `0` to `ns.length - 1`, as over a key list of B41.

A decoded plain record that is not an ordered record is not a
receiver of items 1 and 2, and neither is a value of the kinds that
B41 excludes, such as an array, a Map, a Set, a Date, a binary leaf, a
result object, a wrapper, a key list, a value list, an entry list, a
pair or a chunk. Code reads the global `Object` by that name and the
method by the name `getOwnPropertyNames` on it, or the global
`Reflect` by that name and the method by the name `ownKeys` on it,
and calls it with exactly the argument `x`. There is no optional
access or call, no `call`, `apply` or `bind`, and no method that code
keeps in a binding.

**Uses of the results.** A list of item 1 or 2 is a key list of B41
item 4, with the uses that B41 gives a key list. It is a new Array of
the client realm, not a decoded value and not part of `≈`. Code uses
it only as the receiver of item 3 and in a traversal by index. Code
does not call a method of it, does not iterate, spread or destructure
it, and does not test its identity or write to it. `ns.length` is a
Number and `ns[i]` is a string. Both are read scalars of B30 item 2,
and `ns[i]` is a key operand of B41, as `ks[i]` is. So they go only
where `ks.length` and `ks[i]` go. The key of each element that a
traversal produces is still the index or a literal (B2 item 6).

**`T`.** On the decoded values of the input, the receiver of items 1
and 2 is an ordered record, and each index of item 3 is a nonnegative
integer below `ns.length` (B41 item 4). The decoded kind and the own
keys are part of `≈` (B5, B41 client fact 4), the length of `ns` is
the same in both runs by the claim, and the value of a list index is
the same in both runs. So `T` holds in both runs or in neither. `T` of
B2 item 8 is the check that each read of B45 in the code has such a
receiver and index on the fixed input. `Reflect.ownKeys` throws a
`TypeError` on a value that is not an object, and `T` excludes that
case, because its receiver is an ordered record. Each call makes an
Array. The allocation premise of LLP 0126 B3 covers it, as B2 item 8
reads it for a key list.

**The client record.** These facts hold for each ordered record in
each run, from the pinned production client:

1. **Enumerable string data properties.** The parse makes each own
   property of a record from a member of the text, with a string key,
   as an enumerable, writable and configurable data property (B41
   client fact 1 and fact 6, language fact 5). A JSON text has no
   symbol key.
2. **The writes keep the attributes.** The revival writes each other
   field back with an ordinary assignment, or deletes it (B41 client
   fact 2). An assignment to an existing writable own data property
   defines only its `[[Value]]` (language fact 5), so its attributes
   stay. A deletion removes the property. The write sites of `WS`
   assign a slot that already holds a value, at the string key of a
   field (B41 client fact 3). So no write site of `WS` defines a
   property with a descriptor, a symbol key or an accessor. The client
   defines an accessor on a decoded parent only in the development
   branches that B4 cites.
3. **No later change.** From the settled parse to the sample the own
   keys, their order and their attributes do not change (B41 client
   fact 3, B4).

So each own property of an ordered record is an enumerable data
property with a string key. The record has no symbol key and no
property that is not enumerable. This holds in each run, and also in
the client run of the re-split of a virtual carry, which parses its
rows with the same client.

**Language facts.** The specification gives these facts:

1. **`Object.getOwnPropertyNames`.** `Object.getOwnPropertyNames(O)`
   returns `CreateArrayFromList` of `GetOwnPropertyKeys(O, string)`.
   `GetOwnPropertyKeys` applies `ToObject` to `O`, which returns an
   object unchanged, takes the list of `O.[[OwnPropertyKeys]]()`, and
   keeps each key that is a String, in order. It reads no descriptor,
   so it also keeps a key that is not enumerable.
2. **`Reflect.ownKeys`.** `Reflect.ownKeys(target)` throws a
   `TypeError` when `target` is not an object. Otherwise it returns
   `CreateArrayFromList` of `target.[[OwnPropertyKeys]]()`, which
   keeps every key, the symbols included, in order.
3. **The own keys.** For an ordinary object `[[OwnPropertyKeys]]` is
   `OrdinaryOwnPropertyKeys`: the array index keys in ascending
   numeric order, then the other string keys in the order of their
   creation, then the symbols in the order of their creation (B41
   fact 5). It reads no value and calls no function.
4. **`Object.keys`.** `Object.keys(O)` takes the same list and keeps
   each string key with an own enumerable descriptor (B41 fact 5). So
   on an object whose own properties all have string keys and are
   enumerable, `Object.keys`, `Object.getOwnPropertyNames` and
   `Reflect.ownKeys` give lists of the same keys in the same order.
5. **The attributes.** `CreateDataProperty` defines a property with
   `[[Writable]]`, `[[Enumerable]]` and `[[Configurable]]` true.
   `OrdinarySetWithOwnDescriptor` on an existing writable own data
   property calls `[[DefineOwnProperty]]` with a descriptor that has
   only a `[[Value]]` field, and `ValidateAndApplyPropertyDescriptor`
   sets only the attributes of the fields of that descriptor.
6. **The globals.** `Object` and `Reflect` are data properties of the
   global object with `[[Writable]]` true (clause 18 for the
   properties of clause 19). `%Reflect%` is an ordinary object, and
   its property `ownKeys` is a built-in function.
7. **The new lists.** `CreateArrayFromList` makes a new Array, as B43
   fact 4 states. Its reads are as B43 fact 5 and B44 fact 5 state.

The draft states facts 1–7 with renamed variables and the same steps.

**Open comparison.** Take two completed schedules of one input of `D` under `Π`,
`ΠL` or `ΠN`, and code of `PB` with `T`, SG with `Object` and
`Reflect`, IN, A3 and `WS`, and `NC` of B40 for a Number literal index
of item 3 whose value the language does not fix. The comparison would require that at
corresponding positions `Object.getOwnPropertyNames(x)` and
`Reflect.ownKeys(x)` give lists of the same length with the same
strings in the same order, and `ns.length` and `ns[i]` give the same
Number and the same strings in both runs. In one run each list has
the strings of `Object.keys(x)` in the same order. No read of B45
reaches `%Object.prototype%` or `%Array.prototype%`, so the claim
needs no `OP`.

*Proposed induction.* The proposed induction uses B30 with the
reads of B45 as declared reads. The candidate alignment would put each read at
the same position of the code in both runs, with the same branch tests
and traversal steps. The receivers are corresponding ordered records.
By B41 client facts 3 and 4 they have the same own keys in the same
order at the read. By the client record each own property has a
string key and is enumerable, and there is no symbol key. So by facts
1–4 both methods give in each run the list of `Object.keys(x)`, which
the open comparison of B41 would match across runs. Under SG and IN,
`Object` and `Reflect` are the built-ins, and their properties
`getOwnPropertyNames` and `ownKeys` are the built-in functions. By
fact 7 each list is a new Array with exactly these elements. No step
writes it: the client has no reference to it, the renderer writes no
value (B2 item 3), and the uses above admit no write. The value of a
list index is the same in both runs, and by `T` it is a nonnegative
integer below the length before `ToPropertyKey` makes its key (B44
fact 5). So its key is the decimal digits of that integer, which F3
fixes, and item 3 reads the same length and the same strings, with no
prototype read. By `T` no step throws: the receiver is an object,
`ToObject` returns it, `[[OwnPropertyKeys]]` of an ordinary object
returns normally, and `CreateArrayFromList` cannot fail. No step reads
a value or a descriptor of a field, runs a getter or calls a function
of the program, and no step writes a decoded slot.

**Readings.** These are the intended consequences and the limits of B45:

- **The same keys.** In one run `Object.getOwnPropertyNames(x)`,
  `Reflect.ownKeys(x)` and `Object.keys(x)` on an ordered record give
  the same strings in the same order. So B45 gives no key that B41
  does not give. This depends on the client record. On an object with
  a property that is not enumerable, such as the `length` of an Array,
  or with a symbol key, the lists differ, and B45 does not admit such
  a receiver.
- **R-087.** A field that the revival deletes is in neither list in
  either run. B45 does not tell an authored `undefined` field from an
  absent one.
- **Fresh lists.** Each call makes a new list, so the lists of two
  calls in one run, and of the calls of two runs, are not SameValue.
  B45 claims no identity, and the code tests none.
- **No descriptor and no inherited key.** The two methods read only
  the own keys. B45 claims nothing on property descriptors, on the
  keys of `%Object.prototype%`, on the prototype or on extensibility.
- **B2.** Item 3: SG gets `Reflect`, and IN keeps the functions
  `getOwnPropertyNames` and `ownKeys`. Item 6: a traversal can go over
  these lists as over key lists. Item 8 adds the receiver check above
  and these lists. Items 1, 2, 4, 5 and 7 do not change.
- **B3, `RJ`, `EX` and B4.** A read of B45 is a step of a render. It
  runs no code of the program, makes no registration, and reads and
  writes no chunk field and no decoded slot. So B3, `RJ`, `EX` and B4
  do not change.
- **B6–B8, B16 and B17.** The derivation of B6 has the reads of B45 as
  declared reads and as branch tests of B5, whose congruence is the proposed obligation above. The commit argument of B7 does not read them. The nodes of
  `ΠL` and `ΠN` read `v` only by declared reads. So B8, B16 and B17
  are proposed for inputs of `D` using the reads of B45.

**Carries.** Each identifies the scope of a proposed transfer:

- **Inputs of `D`.** B8, B16 and B17, for `Π`, `ΠL` and `ΠN`. The
  standalone roots `SB` of B14 and `SX` of B15 are in `D`, and are candidates for the
  proposed B45 transfer.
- **The direct carries.** B11–B13 and B18–B20 propose transferring B5 to `SR`, `SRH`,
  `SU`, `SUH`, `SW`, `SWH`, `SJ` and `SJH`, with `≈` of their families.
  B45 uses only that corresponding ordered records have the same own
  keys in the same order, B41 client facts 1–3 and the client record
  above for the client of each run, and SG with `Object` and `Reflect`
  and IN. The lifts propose matching the order only for the root `v` of B11 and
  the record `o` of B13 step 7. The proposed extension concerns these records
  only, under the premises of these inputs and SG with `Object` and
  `Reflect`, with `NC` for a Number literal index that the language
  does not fix. For `SRH`, `SUH`, `SWH` and `SJH` the claim is for the
  container where the lift is for the container.
- **The virtual carries.** B21–B29, B31 Part 2 and B32 Part 2 propose B5
  for the container with `≈` of the base input `B`, through the slice
  transfers and the client run of the re-split, and L1–L3 for the
  actual run. The client run of the re-split parses its rows with the
  same client, so B41 client facts 1–3 and the client record hold for
  it, and `NC` covers it (B40). No string of a hint model begins with
  `$` (KH3 of LLP 0156 B13), so the hint path writes no decoded slot.
  The proposed extension concerns the records of the trees of `MRFH`, `MRLH`,
  `MRUH`, `MRSH`, `MRKH`, `MRIH` and `MRGH`, whose order LLP 0156
  B16–B22 carry from LLP 0159 B19–B25, for the container only, under
  the premises of those parts and SG with `Object` and `Reflect`, with
  `NC` for a Number literal index that the language does not fix. B45
  does not claim that these inputs are in `D`, a replay of the erased
  run, or any host effect of a hint.

**Corrections.** These correct the row of B5 for a dense array and
fold the audit of B44:

1. **The index of a dense array.** The row of B5 for a dense array
   admitted `a[i]` with "a literal or traversal index", with no bound
   and no condition on the literal, and `T` of B2 item 8 had no check
   for it. A decoded dense array is an Array with an own data element
   at each index below its `length`: the parse makes an element at
   each index, and the revival writes each element back with an
   assignment and deletes none
   (`Source packages/react-client/src/ReactFlightClient.js:6530@f732f2ad70f3`,
   B27). An index whose key is not an own index, such as `a[2]` on an
   array with the length 2, `a[0.5]`, `a["01"]`, `a[1e21]`, `a[null]`
   or `a[true]`, makes `[[Get]]` read `%Array.prototype%` and then
   `%Object.prototype%` of each client realm. A host can add
   properties to these objects (B41 fact 7), and `OP` of B42 does not
   state `%Array.prototype%`. So the row did not prove corresponding
   results for such an index. The row now admits only these indices:
   a traversal index, a Number literal whose value is fixed by F1 of
   B40 or else the same in both runs under `NC`, a BigInt literal,
   whose value F1 fixes, and a string literal. Before `ToPropertyKey`
   makes the key, `T` checks that the value of a traversal index, a
   Number literal or a BigInt literal is a nonnegative integer below
   `a.length`, and that a string literal is the decimal digits of such
   an integer, with no sign and no leading zero other than the string
   `"0"`. Then the key is the decimal digits of an integer below
   `a.length`, which F3 and `BigInt::toString` fix, and an own element
   of `a`, so the read reads no prototype. Corresponding arrays have
   the same length, so `T` holds in both runs or in neither. A
   `NumericLiteral` has no sign, so `-1` and `-0` are unary
   expressions and not literals. An index that fails this check, a
   `null` or Boolean literal, a string such as `"01"`, `"1.0"` or
   `"length"`, and an index of another form, such as a read scalar,
   are outside the row. The row of B5, B2 item 8, the reads that B5
   does not declare, B10 and the matrix now state it. B27, B28, B30,
   B31, B33 and B34 read `a[i]` by the row, and do not change: each
   element that they read is an own element.
2. **The lower bound of a list index.** B41 item 4, the `T` of B41,
   B43 and B44, B2 item 8, the arguments, B43 fact 5, B44 correction 1
   and the rows of B5 said "an integer below the length". The argument
   was sound, because a Number literal has no sign and a traversal
   index starts at `0`, but the text did not say so. They now say "a
   nonnegative integer below the length", and B41 item 4 states why a
   list index cannot be negative. The key of such an index is the
   decimal digits of the integer, with no sign (F3).
3. **Short lines.** A short line in the list of B10 and one in the
   readings of B43 are joined to the lines around them. The text is
   the same.
4. **The other index forms.** The last sentence of B44 correction 1
   named "an index of the row for a dense array" with the numeric
   literals, but that row admitted any literal, a string or a BigInt
   literal included. That sentence now names the numeric literal key
   of the row `x.k` of B5 and the index of B36 item 3, and points to
   correction 1 above for the index of a dense array.

**What B45 does not claim.** No result for a receiver that is not an
ordered record, for an index of a list that is not a list index below
the length, or for a Number literal index that the language does not
fix without `NC`. No claim on `Object.getOwnPropertySymbols`,
`Object.getOwnPropertyDescriptor`, `Object.getOwnPropertyDescriptors`,
`Reflect.getOwnPropertyDescriptor`, `Reflect.has`, `Reflect.get`,
`Object.getPrototypeOf`, `Reflect.getPrototypeOf`,
`Object.isExtensible`, `Object.isFrozen` or other reflection, on the
identity of a list, on a method, an iteration, a spread, a
destructuring or a write of it, on the authored value of a deleted
field, or on the own keys of a record whose own-key order is not in
the observation. For a dense array, no claim on an index outside the
row of B5. B45 adds no wire form, no tree family, no `use` operand
class, no element kind, no key rule of B2 item 6 and no ruling. It
adds `Reflect` to SG and no other premise.

**Limits.** Each names its first missing obligation.

- **Other records.** `Object.getOwnPropertyNames` and
  `Reflect.ownKeys` of a record that is not an ordered record need the
  order of its own keys in the observation of its family.
- **Other receivers.** An array has the own property `length`, which
  is not enumerable, so its lists are not those of `Object.keys`. An
  array, a collection, a Date, a binary leaf, a result object, a
  wrapper, a key list, a value list, an entry list, a pair or a chunk
  needs its own row (B5, LLP 0157 B7). A Proxy runs traps. No decoded
  record is a Proxy.
- **Other reflection.** Descriptors, symbols, the prototype and
  extensibility each need a row of B5, and a descriptor read needs the
  attributes in the observation. `for…in`, `Object.fromEntries`,
  spread and serialization each need a row of B5.
- **The lists as values.** A method, an iteration, a spread or a
  destructuring of a list reads properties of `%Array.prototype%` and
  calls its functions, and needs a row of B5 for that form. An
  identity test, a write or a new use of a list needs a row of B5.
- **Other indices of a dense array.** An index that is not an own
  index reads `%Array.prototype%` and `%Object.prototype%`, and needs
  a premise like `OP` for `%Array.prototype%` and a row of B5.
- **The other limits.** As in the limits of B30–B44.

### B46: Computed indices of a dense array and of an enumeration list

Prose-only. The row of B5 for a dense array reads `a[i]` only with a
traversal index or a literal (B45 correction 1), and B41 item 4 reads
`ks[i]`, `vs[i]`, `es[i]` and `ns[i]` only with a traversal index or
a Number literal. This section widens these element reads to an index
operand that is a read scalar of B30 item 2 or a list element of B30
item 2, with the own-index check of B45 correction 1 in `T`. As B38
does for a typed array, it states the check for each kind of operand.
The prose argument explains the proposed extension of the congruence of the reads to every input
of `D`, with the
premises of B1–B4, and states where the earlier lifts carry them. It
folds the audit of B45. For the language facts it reads the ECMAScript
specification: the 2025 edition and the current draft, which state
these steps with the same results. B46 adds no input, no wire form, no
tree family, no `use` operand class, no element kind, no key rule of
B2 item 6 and no premise. No model result is a premise. No model run
checks the reads.

**The admitted reads.** A read of B46 is one of these, in code of
`PB`:

1. **Dense array.** `a[x]`, with a decoded dense array `a` of the row
   of B5 and an index operand `x`.
2. **Enumeration list.** `ks[x]`, `vs[x]`, `es[x]` or `ns[x]`, with an
   index operand `x`, on a key list of B41 item 3, a value list of B43
   item 1, an entry list of B44 item 1 or a list of B45 items 1 and 2.
   These are the outer lists. The reads `p[0]` and `p[1]` of a pair of
   B44 item 3 do not change: their index is exactly the literal `0` or
   `1`.

An **index operand** is one of these values:

- a **read scalar** of B30 item 2: `undefined`, `null`, a boolean, a
  Number, a BigInt or a string that is the result of a declared read,
  such as `x.k`, `a.length`, `ks[j]`, `p[0]`, `m.get(k)` or a scalar
  `vs[j]`, the result of an earlier read of B46 included;
- a **list element** of B30 item 2: the current element of a
  traversal of B2 item 6 over a literal list, when that element is a
  `Literal`. So it is `null`, `true`, `false`, a Number literal, a
  BigInt literal or a string literal of the code.

An index operand is not a traversal index or a literal written as the
index. The row of B5 and B41 item 4 admit these, and B46 does not
change them. It is not text, `String(n)`, a concatenation, the result
of arithmetic, of a unary `-`, of a kind test, a comparison, a `has`,
a presence read or another operation, an object or a symbol. Code
reads the element by the computed key on the receiver, with no
optional access, no method and no write.

**The keys by kind.** These are the index operands for which `T`
holds. `L` is the length of the receiver: `a.length`, or the length of
the list. Facts 1–4 below give the key of each kind:

- **A Number `x`.** The key is `Number::toString(x, 10)`. `T` holds
  exactly when `x` is an integer with `0 ≤ x < L`, or `x` is negative
  zero and `L > 0`. Negative zero gives the key `"0"`, so it reads the
  element at index 0. `NaN` gives `"NaN"`, an infinity gives
  `"Infinity"` or `"-Infinity"`, `1.5` gives `"1.5"` and `-1` gives
  `"-1"`. These keys, and the key of an integer not below `L`, name no
  own element, so `T` fails. More generally, for an index `m < L`,
  the exact decimal integer spelling of `m` rounds to the Number
  `m` because `L < 2^32`. Each finite nonzero Number spelling
  allowed by `Number::toString` must round back to its input
  (B40 fact 5), so no non-integer Number can give such digits.
  A list element is never negative zero, because a `NumericLiteral`
  has no sign. Negative zero comes only from a read scalar, such as
  a field of `MRS`.
- **A BigInt `x`.** The key is `BigInt::toString(x, 10)`. `T` holds
  exactly when `0 ≤ x < L`. A negative BigInt gives `"-"` and its
  digits. That key, and the key of a BigInt not below `L`, name no own
  element, so `T` fails.
- **A String `x`.** The key is `x`. `T` holds exactly when `x` is the
  decimal digits of an integer `m` with `0 ≤ m < L`, with no sign, no
  leading zero other than the string `"0"`, no point, no exponent and
  no white space. Then `x` is `ToString(m)`. `"01"`, `"+1"`, `"1.0"`,
  `" 1"`, `"1e0"`, `"0x1"` and `"-0"` are not such digits, so `T`
  fails. `"length"` names the own `length` of `a` or of a list, not an
  element, so `T` fails also for it. The row of B5 and B41 item 4 read
  the length only by the name `length`.
- **`undefined`, `null`, `true` and `false`.** The keys are
  `"undefined"`, `"null"`, `"true"` and `"false"`. None is the key of
  an element, so `T` fails.

So when `T` holds, the key is the decimal digits of an integer `m`
with `0 ≤ m < L`, with no sign. An Array has a `length` below `2^32`
(fact 3), so `m` is below `2^53`. The key of a Number is fixed by F3
of B40, the key of a BigInt by `BigInt::toString` (B33), and a string
is its own key. So no key of B46 needs `NC`. Unlike a typed array, an
Array does not take a canonical numeric index: the key must be the
text of an element exactly.

**`T`.** On the decoded values of the input, the receiver of item 1
is a decoded dense array, the receiver of item 2 is a list of the
kinds above, and the index operand has a kind and a value for which
the condition above holds. The decoded kind and the length of `a` are
part of `≈` (B5). The length of a list is the same in both runs by
the claims of B41, B43, B44 and B45. Corresponding read scalars are
SameValue (B30, B34), and a list element is the same `Literal` of the
code at the same step, whose value is fixed by F1 of B40 or else the
same in both runs under `NC`. So `T` holds in both runs or in neither.
`T` of B2 item 8 is the check that each read of B46 in the code has
such a receiver and operand on the fixed input. The operand is
evaluated before the read, and its own declared read meets `T` first.
`ToPropertyKey` of a Number or a BigInt makes a string. The
allocation premise of LLP 0126 B3 covers it, as B2 item 8 reads it.

**The receivers.** Each receiver has an own data element at each
index below its length, with no accessor and no hole:

- **A decoded dense array.** The parse makes each JSON array by the
  evaluation of an array literal (B40 fact 7), which defines an own
  data element at the key `ToString(𝔽(n))` for each index `n` below
  its length (fact 1). The revival writes each element back with an
  assignment and deletes none
  (`Source packages/react-client/src/ReactFlightClient.js:6530@f732f2ad70f3`).
  An assignment to an existing writable own data property defines only
  its `[[Value]]` (B45 language fact 5), so each element stays an own
  data property. The write sites of `WS` assign a slot that already
  holds a value (B41 client fact 3), and the client defines an
  accessor on a decoded parent only in the development branches that
  B4 cites. So no write adds or deletes an element of `a`, changes
  its length or makes an element an accessor (B4, B45 correction 1).
- **An enumeration list.** `CreateArrayFromList` makes a new Array with
  an own data element at each index below its length (fact 1, B43
  fact 4, B44 fact 3). No step writes it after its creation (B43, B44,
  B45).

**Language facts.** The specification gives these facts:

1. **The elements.** `ArrayAccumulation` of an array literal and
   `CreateArrayFromList` call `CreateDataPropertyOrThrow(array,
   ToString(𝔽(n)), value)` for the indices `n` from 0 in order. So the
   own elements of such an Array have the keys `ToString(𝔽(n))`, the
   decimal digits of `n`, for each `n` below its length.
2. **The read.** For `a[x]`, the property access evaluates `a` and then
   `x` with `GetValue`, and gives a reference whose name is the value
   of `x` (`EvaluatePropertyAccessWithExpressionKey`). `GetValue` of
   that reference applies `ToObject` to `a`, which returns `a`, and
   `ToPropertyKey` to the name when it is not a property key, and then
   calls `a.[[Get]]`. `ToPropertyKey` calls `ToPrimitive(x, string)`,
   which returns a value that is not an object unchanged with no
   property read, and then `ToString`, which returns a String
   unchanged, gives `"undefined"`, `"null"`, `"true"` and `"false"`,
   `Number::toString(x, 10)` for a Number and `BigInt::toString(x,
   10)` for a BigInt (B38 fact 1). It throws only for a Symbol.
3. **The Array.** An Array is an exotic object only in its
   `[[DefineOwnProperty]]`. Its other essential internal methods are
   those of an ordinary object, so its `[[Get]]` is `OrdinaryGet`. Its
   `length` is a nonnegative integral Number below `2^32`.
   `OrdinaryGet(O, P)` takes `O.[[GetOwnProperty]](P)`. When that is a
   data descriptor it returns its `[[Value]]`, with no prototype read.
   Only when it is `undefined` does it read the prototype. The
   prototype of each receiver is `%Array.prototype%`, and B46 reaches
   it in no case that `T` admits.
4. **The text of an index.** `Number::toString(x, 10)` gives `"0"` for
   both zeros, and for an integer `x` with `0 < x < 2^53` the decimal
   digits of `x` with no leading zero (B40 fact 5 and F3).
   `BigInt::toString(x, 10)` gives the decimal digits of a nonnegative
   `x` with no leading zero other than for `0`.

None of these steps reads a property of an object other than the
element, or calls a function of the program, on a primitive operand.
The draft states facts 1–4 with renamed variables and the same steps.

**Open comparison.** Take two completed schedules of one input of `D` under `Π`,
`ΠL` or `ΠN`, and code of `PB` with `T`, the premises of the row of B5
for a dense array for item 1 and of B41, B43, B44 or B45 for the list
of item 2, the premises of the read that gives a read scalar operand,
and `NC` of B40 for a Number literal list element whose value the
language does not fix. The comparison would require each read of B46 to give corresponding
results at corresponding positions: the element of `a` or of the list
at the same index `m` in both runs. No read of B46 reaches
`%Array.prototype%` or `%Object.prototype%`, so the claim needs no
`OP`.

*Proposed induction.* The proposed induction uses B30 with the
reads of B46 as declared reads. Each run of a render is finite (B6),
and the operand of a read is evaluated before the read. So the
induction reaches an operand before the read that takes it, also when
the operand is the result of an earlier read of B46, as in `a[a[0]]`.
The candidate alignment would put each read at the same position of the code
in both runs, with the same branch tests and traversal steps. The
receivers correspond: the same length and corresponding elements for
a dense array (B5), and the same length and the same or corresponding
elements in the same order for a list (B41, B43, B44, B45). A read
scalar operand is SameValue in both runs by the induction, and by
fact 6 of B30 it is the same value of the language. A list element is
the same `Literal` at the same step, and its value is fixed by F1 or
the same under `NC`. By `T` the key is the decimal digits of one
integer `m` below the length, the same in both runs: by fact 4 and F3
for a Number, by fact 4 for a BigInt, and as itself for a string. By
fact 1 and the receivers above, that key names an own data element of
each receiver. So by fact 3 the read returns the element at index `m`
in each run, with no prototype read. That is the element read of the
row of B5, or of B41 item 4, B43 item 2, B44 item 2 or B45 item 3,
with an index of the value `m`, which is the case used to propose correspondence of the two results. By `T` no step throws: `ToPropertyKey` of a primitive
that is not a Symbol does not throw, and `OrdinaryGet` of an own data
property returns normally. No step runs a getter or calls a function
of the program, and no step writes a decoded slot or a list.

**Readings.** These are the intended consequences and the limits of B46:

- **Results.** The result of a read of B46 is the result of the read
  of its receiver with the index `m`. So it goes only where that read
  goes: a scalar element of `a`, `ks[x]`, `ns[x]` and a scalar `vs[x]`
  are read scalars of B30 item 2, and `ks[x]` and `ns[x]` are key
  operands of B41. An object element of `a` and an object `vs[x]` are
  decoded values, with the rows of B5 for their kind. `es[x]` is a
  pair of B44, read only by `p[0]` and `p[1]`. A chunk is an operand
  of `use` only when it is an admitted chunk at a position that the
  read with the index `m` reaches (B2 item 5). So B46 adds no `use`
  operand class and no identity test.
- **Closure.** The read scalars of B30 item 2 now include the results
  of B46. A result of B46 can be the index operand of a later read of
  B46, and it goes where B30 item 2 lets a read scalar go, as an
  argument of B30, an operand of B34, B38 and B39, or a key operand of
  B41 and B42. Each such chain is finite, because the operand is
  evaluated before the read, which gives the order for the proposed B30 induction. A
  result of B46 is not text, a key rule of B2 item 6 or a receiver of
  another form.
- **Signed zero.** A negative zero operand reads index 0 of a receiver
  that is not empty, because its key is `"0"`. B46 admits no string
  `"-0"`. B46 does not claim that a read tells negative zero from
  `+0`, and the element that it reads is the same in both runs.
- **The pairs.** The reads of a pair stay `p[0]` and `p[1]` with the
  literal `0` or `1`. A computed index of a pair is outside, and B44
  needs no wider index.
- **No other key.** Under `T` no read of B46 reaches `OrdinaryGet` of
  `%Array.prototype%`, so it reads no method and no property of a
  prototype. A key that fails `T` is outside, and B46 does not claim
  what its read gives.
- **B2.** Item 3: B46 reads no binding. Item 6: the key of each element
  that a traversal produces is still the index or a literal, not an
  index operand. Item 8 adds the operand check above and the string of
  a key. Items 1, 2, 4, 5 and 7 do not change.
- **B3, `RJ`, `EX` and B4.** A read of B46 is a step of a render. It
  runs no code of the program, makes no registration, and reads and
  writes no chunk field and no decoded slot. So B3, `RJ`, `EX` and B4
  do not change.
- **B6–B8, B16 and B17.** The derivation of B6 has the reads of B46 as
  declared reads and as branch tests of B5, whose congruence is the proposed obligation above. The commit argument of B7 does not read them. The nodes of
  `ΠL` and `ΠN` read `v` only by declared reads. So B8, B16 and B17
  are proposed for inputs of `D` using the reads of B46.

**Carries.** Each identifies the scope of a proposed transfer. Item 1 has
the extent of the row of B5 for a dense array, and item 2 the extent
of the list that it reads:

- **Inputs of `D`.** B8, B16 and B17, for `Π`, `ΠL` and `ΠN`. The
  standalone roots `SB` of B14 and `SX` of B15 are in `D`, and are candidates for the
  proposed B46 transfer.
- **The direct carries.** B11–B13 and B18–B20 propose transferring B5 to `SR`, `SRH`,
  `SU`, `SUH`, `SW`, `SWH`, `SJ` and `SJH`, with `≈` of their
  families: corresponding dense arrays have the same length and
  corresponding elements. Each run decodes its arrays with the same
  client, so the receivers above hold for it. A read scalar operand is
  SameValue by the scalar row of B5 for each lift that reads B5, as in
  B34 and B38, and a list element is code. The proposed transfer of item 1 uses those premises. Item 2 would transfer only for lists already within the proposal:
  for the root `v` of B11 and the record `o` of B13 step 7, as B41 and
  B43–B45 state. For `SRH`, `SUH`, `SWH` and `SJH` the claim is for the
  container where the lift is for the container.
- **The virtual carries.** B21–B29, B31 Part 2 and B32 Part 2 propose B5
  for the container with `≈` of the base input `B`, through the slice
  transfers and the client run of the re-split, and L1–L3 for the
  actual run. The client run of the re-split parses its rows with the
  same client, so the receivers above hold for it, and `NC` covers it
  (B40). A read scalar operand is SameValue for the container, as in
  B34. No string of a hint model begins with `$` (KH3 of LLP 0156
  B13), so the hint path writes no decoded slot. The proposed transfer of item 1 concerns `MH`, `MXH`, `MBH`, the classes of B24, `MRFH`, `MRLH`, `MRUH`,
  `MRSH`, `MRKH`, `MRIH` and `MRGH`, and the proposed transfer of item 2 concerns the lists of
  the records of the trees of `MRFH`, `MRLH`, `MRUH`, `MRSH`, `MRKH`,
  `MRIH` and `MRGH`, for the container only, under the premises of
  those parts. B46 does not claim that these inputs are in `D`, a
  replay of the erased run, or any host effect of a hint.

**Corrections.** These fold the audit of B45:

1. **The source line of the array branch.** B45 correction 1 and the
   Sources cited the head of `reviveModel` at line 6515 for the array
   branch. They now cite the array branch at lines 6530–6533, which
   the source index now lists
   (`Source packages/react-client/src/ReactFlightClient.js:6530@f732f2ad70f3`).
   The fact does not change.
2. **The lists of B45 in B2.** B2 item 6 named the key list of B41,
   the value list of B43 and the entry list of B44, but not the lists
   of B45, which B41 item 4 makes key lists. Item 6 now names them.
   The traversal does not change.

**What B46 does not claim.** No result for an index operand that
fails `T`, for an operand of another form, such as text, the result of
arithmetic or of `String(n)`, a kind test, a comparison, a `has` or a
presence read, an object or a symbol, or for a Number literal list
element that the language does not fix without `NC`. No result for a
computed index of a pair, of `C`, of a typed array other than B38 and
B39, or of another receiver. No claim on the value of a key that
fails `T`, on the prototype, on a method, an iteration, a spread, a
destructuring or a write of an array or a list, or on the identity of
an element. B46 adds no wire form, no tree family, no `use` operand
class, no element kind, no key rule of B2 item 6, no premise and no
ruling.

**Limits.** Each names its first missing obligation.

- **Other operands.** An index from arithmetic, such as `i + 1` or
  `a.length - 1`, from text or from another operation needs a row of
  B5 for that form.
- **Other literal indices.** A BigInt or a string literal written as
  the index of a list of B41, B43, B44 or B45 is outside B41 item 4.
  It needs only the check of B46, but no section admits it.
- **Indices that are not own.** A key that fails `T` reads
  `%Array.prototype%` and `%Object.prototype%`, and needs a premise
  like `OP` for `%Array.prototype%` and a row of B5.
- **Other receivers.** A pair, `C`, a result object, a wrapper, a
  collection, a Date or a binary leaf needs its own row (B5,
  LLP 0157 B7). A typed array has B36, B38 and B39.
- **The other limits.** As in the limits of B30–B45.

### B47: Valid Date values in fresh trees, with and without hints

Prose-only. Take `B` of LLP 0159 B26 over a base of B1. The proposed transfer of B32 Part 1 uses its four prerequisites with these changes. The certified
observation adds Date kind and finite epoch at each new slot, and
LLP 0161 B19 gives the delivery cases for each holder and `q`. The
site argument of LLP 0160 B1 items 2–4, and B11 for `MX1`, still
applies: no iterator outcome reaches a new Date, and its producer
step adds no call, unit, task or reference and changes no site state.
The family lemmas of the base are unchanged. Membership of these hint-free inputs in `D` is part of the open transfer.

The permitted `use` operand is still the strong chunk, not a Date.
The delivery argument initializes it once with the corresponding kind
and epoch even if React changes the time of the parse (`EX`). The
reference-write sites of B4 never write into or through the Date.
No new scalar, collection key or lookup argument is admitted. Map
construction preserves the unchanged key sequence, and an admitted
lookup has the same match in both runs and returns corresponding
values, now possibly Dates (B30). For Date method calls use only the
receiver paths of B35; in particular a Map value in the observation
does not add a method call on a direct `m.get(k)` result to that
grammar. Under its SG, IN, `DW` and `T`, B35's kind, epoch and UTC
read arguments apply to the admitted paths, with client `DI` only for
the ISO-text read. Producer DS is not a substitute for `DI`.
The proposed transfer targets B8, B16 and B17 with the B35 reads under their respective premises. No identity, setter, conversion, time-zone
or locale read is added.

For `BH` of LLP 0156 B23 (`MRDH`), take the program, profile, host
and slice premises of B32 Part 2, using the family and delivery
facts just described. The inventory gives the main word `w0` under
erasure and the re-split. Extend the program state of `ST-F` with
the Date kind and time value at each retained slot and initialized
result of this family. On receipt that retains a recipe, the bytes
are unchanged; on initialization, case `D` reads that recipe's
marker and deterministically constructs the corresponding Date,
with no new handler or reference. The same write to an own slot,
or initialization at `q`, occurs in the two states under the
slot correspondence, including in a list parse that waits for
another slot. When a list releases, the Map constructor takes the
already decoded value without copying or inspecting its Date data
and uses the same keys in order. No later fill changes a Date
slot. These are the only added effects on the `ST-F` induction,
including initializations triggered by registrations between
receipts. KH3 excludes the Date marker from the hint path, so
deleting a hint slice preserves this state and the applicable
`DW` and `WS` premises. The proposed transfer uses the same root grant, Lemmas N, O, NN and S, L1–L3, delivery, `RJ` and `EX` route as B32.

For two completing runs satisfying those premises, `RS`, and
H1–H3 and `FA` for `ΠN`, the proposed B5–B8 transfer targets equality of sampled container observations with the B35 reads above and `≈` of `B`. This uses
the client run of the re-split. It does not put `BH` in `D`,
run or assert an actual erased replay, or prove equality of host
hint effects. The limits of B35 and LLP 0159 B26 remain in force.
No model checks the lift.

### B48: Invalid Date values in fresh trees, with and without hints

Prose-only. Take `B` of LLP 0159 B27 over a base of B1, with its host
premise DN. The proposed transfer uses the four B32 Part 1 prerequisites as in B47, with these changes. At a nested slot, including a Map value, the decoded
value is plain `null`, as for a `null` leaf of LLP 0159 B19. Its
observation, delivery and reads are those of that leaf. At `q` the
certified observation adds native Date kind and the time value
`TimeClip(P)` of LLP 0159 B27, and LLP 0161 B20 gives the delivery.
The site argument of LLP 0160 B1 items 2–4, and B11 for `MX1`, still
applies: no iterator outcome reaches a new invalid Date, and its
producer step adds no call, unit, task or reference and changes no
site state. Membership of these hint-free inputs in `D` under DN is part of the open transfer.

**The guards that apply.** A nested `null` is a read scalar of B30
item 2 where code reads it. The rows of B5, B30, B34 and B46 apply
to it as to any `null`. In particular the own-index check `T` of B46
rejects it as an index, because `"null"` is not an own index. The
kind test of B35 item 1 gives `false` for it in both runs. At `q`,
the kind test of B35 item 1 applies to the Date that `use(c)` gives:
it reads the global `Date` under SG and the absence of an own
`Symbol.hasInstance` of `%Date%` under IN, and it does not read the
time value. So it gives `true` in both runs. B35 items 2–4 do not
apply to this Date. B35 describes them only for a finite time value,
and under DN0 `toISOString` throws a `RangeError`. Producer DS and
client `DI` are not used. No new scalar, key, lookup argument,
identity, setter, conversion, time-zone or locale read is added.
The proposed transfer targets B8, B16 and B17 with these reads under their premises.

For `BH` of LLP 0156 B24 (`MRDNH`), take the program, profile, host
and slice premises of B32 Part 2, with DN and the family and delivery
facts just described. Extend the program state of `ST-F` as in B47. A
nested slot holds `null` in both states. At `q`, case `D` reads the
marker `"$Dnull"` of the retained recipe and, under DN, constructs
a Date with the same kind and time value in both states, with no new
handler or reference. KH3 excludes the Date marker from the hint
path. The proposed transfer uses the same B32 route as B47. For two
completing runs satisfying those premises, the proposed B5–B8 transfer targets equality of sampled container observations with the reads above and `≈` of `B`. This
does not put `BH` in `D`, run or assert an actual erased replay, or
prove equality of host hint effects. No model checks the lift.

**Limits.** Each names its first missing obligation.

- **Authored round trip.** At a nested slot the decoded `null` is not
  the authored Date. This needs a ruling, as LLP 0159 B27 states.
  B48 adds none.
- **Reads of the time value.** `getTime`, `valueOf`, the UTC getters
  and `toISOString` of the Date at `q` need a row of B5 under DN, with
  the `RangeError` of `toISOString` when the time value is `NaN`.
- **Other hosts.** A client host for which DN fails has no claim at
  `q`.
- **The other limits.** As in B35 and B47, among them Date keys and
  Set members, shared invalid Dates, Date identity and Date-valued
  iterator outcomes.

### B49: Shared valid Date values in fresh trees, with and without hints

Prose-only. Take `B` of LLP 0159 B28 over a base of B1. The proposed transfer uses the four B32 Part 1 prerequisites as in B47, read at each slot of each shared Date. The certified observation adds Date kind and finite
epoch at each slot, with no identity observation, and LLP 0161 B21
gives the delivery cases for each holder and each `q`. The site argument
of LLP 0160 B1 items 2–4, and B11 for `MX1`, still applies: no
iterator outcome reaches a shared Date, and its producer step at each
slot adds no call, unit, task or reference and changes no site state.
The family lemmas of the base are unchanged. Membership of these hint-free inputs in `D` is part of the open transfer.

**The reads that apply.** The reads of B47 apply at each slot, along
the receiver paths of B35, under its SG, IN, `DW` and `T`, with client
`DI` only for the ISO-text read. Each read uses one slot and the
kind and time value of the Date there, so it does not depend on
another slot of the same authored Date. No identity read is declared:
B5 declares no identity test between decoded objects and no decoded
object as a key, and a Date is not a lookup argument of B30 item 2.
So `===` of two Date slots, `Object.is` and a Date as a Map or Set
key stay outside. No new scalar, key, lookup argument, setter,
conversion, time-zone or locale read is added. The proposed transfer targets B8, B16 and B17 with these reads under their premises.

For `BH` of LLP 0156 B25 (`MRDSH`), take the program, profile, host
and slice premises of B32 Part 2, with the family and delivery facts
just described. Extend the program state of `ST-F` as in B47, with one
Date kind and time value per retained slot and per initialized
result. Case `D` constructs each Date from the marker of its own
recipe, so the two states make the same write at each slot under the
slot correspondence. KH3 excludes the Date marker from the hint path.
The proposed transfer uses the same B32 route as B47. For two completing runs
satisfying those premises, the proposed B5–B8 transfer targets equality of sampled container observations with the reads above and `≈` of `B`. This uses the
client run of the re-split, a virtual run. It does not put `BH` in
`D`, run or assert an actual erased replay, or prove equality of host
hint effects. No model checks the lift.

**Limits.** Each names its first missing obligation.

- **Authored aliasing.** The decode does not keep the alias between
  slots of one authored Date, as LLP 0159 B28 states. B49 adds no
  ruling.
- **Identity reads.** As in the Date identity limit of B35.
- **The other limits.** As in B35, B47 and LLP 0159 B28, among them
  Date keys and Set members, Dates shared through a shared node,
  mutable Dates, shared invalid Dates and Date-valued iterator
  outcomes.

## Boundary contract

**Premises.** An input of `D` with the family premises of B1, the
program `Π`, code of `PB` with `T`, SG of B2 item 3 for code that
reads the global `Array`, `String`, `Date`, `Object` or `Reflect`, `RS` with `RW`, `WS`, and the
host premise `EL` of B3. For B11, an input of `SR` with the premises of its
family `F`, P1–P8 of LLP 0155 B1 and NS, SV, IN and H1–H3 of LLP 0160
B1, the program `ΠS`, and the same renderer, React and host premises.
For an input of `SRH`, also HD, HN, CD, HL and HE of B11, SIR of B21
for the run of the input, and a
client made without `unstable_allowPartialStream`, as for `SR`. For
B12, an input of `SU` with the premises of LLP 0126 B1–B4, the execution
premise of LLP 0156 B12 as B12 states it (no model with ledger data or
a ledger total, no cache, ledger, hint or other React or Flight call
in an execution under the request, a call of a `cache` wrapped
function by request code outside such an execution not restricted,
Node request storage supported, `run` and context capture synchronous
and scheduling no job, and no external async hook acting on the
request or its units), P1–P5 of LLP 0155 B1 read for its handle, NS, SV, IN
and H1–H3 of LLP 0160 B1 with SV read as the service of LLP 0126 B3–B4
and LLP 0141 B11, a client made without `unstable_allowPartialStream`,
the program `ΠS` and the same renderer, React and host premises. For
an input of `SUH`, the premises of LLP 0143 and, for its inputs,
LLP 0144, with the ledger premise of LLP 0148 B2, the handle and
client premises of `SU`, HD, HN, CD, HL and HE of B11, and SIR of B21.
`SUH` is
not claimed to be in `D`. For B13, an input of `SW` with the premises
of its family `F` and its Boundary contract, the ledger premise of
LLP 0148 B2, P1–P5 of LLP 0155 B1 read for its handle, NS, SV, IN and
H1–H3 of LLP 0160 B1 with SV read as in B13, a client made without
`unstable_allowPartialStream`, the program `ΠS` and the same renderer,
React and host premises. For an input of `SWH`, also HD, HN, CD, HL
and HE of B11 and SIR of B21. For B14, an input of `SB` with the premises of
LLPs 0127–0128 and items 1–6 of B14, which put it in `D`: G, BB, HR,
BD, LG, the client made without `unstable_allowPartialStream`, P1–P5
of LLP 0155 B1 read for its handle, NS, SV, IN and H1–H3 of LLP 0160
B1 and A1–A7 of LLP 0161 B1. Also the program `ΠS` and the same
renderer, React and host premises. For B15, an input of `SX` with the
premises of LLP 0130 B1–B5, for `SXB` also those of LLPs 0127–0128,
and items 1–4 of B15, which put it in `D`: G, LG, for `SXB` BB, HR
and BD, the client made without `unstable_allowPartialStream`, P1–P5
of LLP 0155 B1 for its handle with P2 replaced by the reader structure
of LLP 0157 B4, NS, SV, IN and H1–H3 of LLP 0160 B1 and A1–A7 of
LLP 0161 B1. Also the program `ΠX` and the same renderer, React and
host premises. For B16, an input of `D` with the premises of B1, a
program of `ΠL` and the same renderer, React and host premises. For
`SX`, `SB` and `SU`, the premises of B15, B14 and B12 that put the
input in `D`. For B17, the premises of B16 with a program of `ΠN`,
H1–H3 of LLP 0141 B7 for each path-N registration and `FA` for each
loop. For B18, an input of `SR`, `SRH`, `SU`, `SUH`, `SW` or `SWH`
with the premises of B11, B12 or B13 for it, with P1–P7 of LLP 0155
B1 and the fixed lists of B16 for each node in place of P8, a direct
program of `ΠL` or `ΠN` in place of `ΠS`, with H1–H3 and `FA` for
`ΠN`, and the same renderer, React and host premises. For B19, an
input of `SJ`: a root of LLP 0156 B1 with `k ≥ 2` single-shot fields
and no other field, with the premises of LLP 0156 B1, B11 and its
Boundary contract, among them the ledger premise of LLP 0148 B2 with
the bridge of LLP 0156 B2 and the profile of LLP 0126 B1, so a client
made without `unstable_allowPartialStream`; P1–P5 of LLP 0155 B1 for
each handle, NS, SV, IN and H1–H3 of LLP 0160 B1 with SV read as
LLP 0156 B7; P6, P7 and the fixed lists of B16 in place of P8; a
direct program of `ΠL` or `ΠN`, with H1–H3 and `FA` for `ΠN`; and
the same renderer, React and host premises. `SJ` is not claimed to
be in `D` under these premises. For B20, an input of `SJH`: an input
of `KH` of LLP 0156 B13 whose base input is in `SJ`, with the premises
of B19 for the base input, KH1–KH5 of LLP 0156 B13, HD, HN, CD, HL and
HE of B11, SIR of B21, a direct program of `ΠL` or `ΠN`, and the same renderer,
React and host premises. For B21, an input of `MH` of LLP 0156 B14:
a base input of `M` with the premises of `M` of LLP 0156 B10 and of
LLP 0134, the premise of no authored ledger use of LLP 0156 B12 with
the first and third items of its execution premise and its host
premise, EH of LLP 0156 B14 in place of the second item, KH1–KH5 as
LLP 0156 B14 reads them, the family premises of B1 for the base
input read for the client run of the re-split, HD, HN, CD, HL and HE
of B11, a program of `Π`, `ΠL` or `ΠN`, with H1–H3 and `FA` for
`ΠN`, and the same renderer, React and host premises. `MH` is not
claimed to be in `D`. For B22, an input of `MXH` of LLP 0156 B14: a
base input of `MX` with the premises of LLP 0157 B1 and the bounds of
LLP 0157 B4, the premises of B21 with `MX` in place of `M`, P1–P5 of
LLP 0155 B1 for each handle with P2 replaced by the reader structure
of LLP 0157 B4 for an `X` handle, a program of `Π`, `ΠL` or `ΠN`, with
H1–H3 and `FA` for `ΠN`, and the same renderer, React and host
premises. `MXH` is not claimed to be in `D`. For B23, an input of
`MBH` of LLP 0156 B14: a base input of `MB` with the premises of
LLP 0158 B1, the premises of B22 with `MB` in place of `MX`, SV with
the service of LLP 0158 B8, the stable input SI of B23, a program of
`Π`, `ΠL` or `ΠN`, with H1–H3 and `FA` for `ΠN`, and the same
renderer, React and host premises. `MBH` is not claimed to be in `D`.
For B21 and B22 also SIR of B21. For B24, an input of `MX1H`, `MB1H`
or `MB1+H` of LLP 0156 B15, or of `MBH`, `MB1H` or `MB1+H` with the
widening of LLP 0158 B13: a base input with the premises of LLP 0157
B12, LLP 0158 B12 or B14, or LLP 0158 B1, with that widening where it
applies, the premises of B21 with that base in place of `M`, SV with
the service of LLP 0157 B6 or LLP 0158 B8, SIR, SI when the base has a
Blob leaf, a program of `Π`, `ΠL` or `ΠN`, with H1–H3 and `FA` for
`ΠN`, and the same renderer, React and host premises. These inputs are
not claimed to be in `D`. For B25, an input of `MRFH` of LLP 0156 B16:
a base input of `MRF` of LLP 0159 B19 with the premises of LLP 0159
B1, B12–B15, B17 and B19 over those of its own base input that B21–B24
take, the premise of no authored ledger use of LLP 0156 B12 with EH,
KH1–KH5 and KR of LLP 0156 B16, the family premises of B1 with SV
read as the service of LLP 0159 B8 and B19, HD, HN, CD, HL and HE of
B11, SIR, SI when the base input has a Blob, a program of `Π`, `ΠL` or
`ΠN`, with H1–H3 and `FA` for `ΠN`, and the same renderer, React and
host premises. `MRFH` is not claimed to be in `D`. For B26, an input
of `MRL` of LLP 0159 B20 over a base of B1 with the premises of that
section is a candidate for `D`, with A1–A7 of LLP 0161 B1 read by LLP
0161 B13. An input of `MRLH` of LLP 0156 B17 takes the premises of B25 with `MRL`
in place of `MRF`, and is not claimed to be in `D`. For B27, an input
of `MRU` of LLP 0159 B21 over a base of B1 with the premises of that
section is a candidate for `D`, with A1–A7 of LLP 0161 B1 read by LLP
0161 B14. An input of `MRUH` of LLP 0156 B18 takes the premises of B26 with `MRU`
in place of `MRL`, and is not claimed to be in `D`. For B28, an input
of `MRS` of LLP 0159 B22 over a base of B1 with the premises of that
section is a candidate for `D`, with A1–A7 of LLP 0161 B1 read by LLP
0161 B15. An input of `MRSH` of LLP 0156 B19 takes the premises of B27 with `MRS`
in place of `MRU`, and is not claimed to be in `D`. For B29, an input
of `MRK` of LLP 0159 B23 over a base of B1 with the premises of that
section is a candidate for `D`, with A1–A7 of LLP 0161 B1 read by LLP
0161 B16. An input of `MRKH` of LLP 0156 B20 takes the premises of B28 with `MRK`
in place of `MRS`, and is not claimed to be in `D`. For B30, the
premises of the lift that it carries, with code of `PB` that can make
the lookups of B30 under `T`, IN and A3 as stated, and SG of B2
item 3 for the argument forms `String(i)` and `String(n)` and the
kind tests `Array.isArray(x)` and `x instanceof Date`, with IN for the
function `Array.isArray`. For B31, an
input of `MRI` of LLP 0159 B24 over a base of B1 with the premises of
that section is a candidate for `D`, with A1–A7 of LLP 0161 B1
read by LLP 0161 B17. An input of `MRIH` of LLP 0156 B21 takes the premises of B29 with
`MRI` in place of `MRK`, and is not claimed to be in `D`. For B32, an
input of `MRG` of LLP 0159 B25 over a base of B1 with the premises of
that section is a candidate for `D`, with A1–A7 of LLP 0161 B1
read by LLP 0161 B18. An input of `MRGH` of LLP 0156 B22 takes the premises of B31 with
`MRG` in place of `MRI`, and is not claimed to be in `D`. The
comparisons of B32 Part 3 use B40 when a conversion is unfixed. For
B33, the premises of the lift that it carries, SG of B2 item 3 for each call of `String` by
code of `PB`, which B2 item 7 and B30 also read, and the allocation
premise of LLP 0126 B3 for the strings of its text forms. For B34, the
premises of the lift that it carries, with code of `PB` that can make
the comparisons of B34 under `T`, and the allocation premise of
LLP 0126 B3 for a BigInt that `StringToBigInt` makes. The comparisons
read no global binding. For B35, the premises of the lift that it
carries, with code of `PB` that can make the Date reads of B35 under
`T`, SG of B2 item 3 with the global `Date` of the components and of
the client decoder, IN for `%Date%` and `%Date.prototype%`, `DW`, `DI`
for `toISOString`, and the allocation premise of LLP 0126 B3 for its
string. The Dates are the valid Dates of the ordinary part of `M`,
`MX` or `MB` with the premises of LLP 0133 and LLP 0156 B10 item 1.
For B36, the premises of the lift that it carries, with code of `PB`
that can make the typed-array reads of B36 under `T`, SG of B2 item 3
with the eleven typed-array globals of the client decoder, IN for
`%TypedArray.prototype%` and the prototypes of the eleven kinds,
`TS`, `LE` for an element read of a kind with more than one byte per
element, and the allocation premise of LLP 0126 B3 for a BigInt
element. The typed arrays are the binary leaves of LLP 0107 of those
kinds in the ordinary part of the base input and in the outcomes of
its handles. For B37, the premises of the lift that it carries, with
code of `PB` that can make the reads of B37 under `T`, SG of B2 item 3
with the global `DataView` of the client decoder, IN for
`%ArrayBuffer.prototype%` and `%DataView.prototype%`, `TS` for each
decoded `ArrayBuffer` and `DataView`, and the allocation premise of
LLP 0126 B3 for a BigInt result. B37 needs no `LE`. The values are the
binary leaves of LLP 0107 of the kinds `ArrayBuffer` and `DataView` at
the same positions. For B38, the premises of B36 for a key and of B37
for an offset, with code of `PB` that can make the reads of B38 under
its `T`, and the allocation premise of LLP 0126 B3 for the string of a
key. For B39, the premises of B37 for a byte order and of B36 for a
key, with code of `PB` that can make the reads of B39 under its `T`,
and the allocation premise of LLP 0126 B3 for the string of a key.
For B40, `NC` for code with a numeric conversion that the language
does not fix, and no premise for code whose conversions are all fixed.
For B41, the premises of the lift that it carries, with code of `PB`
that can make the reads of B41 under its `T`, SG of B2 item 3 with the
global `Object` for code that calls `Object.hasOwn` or `Object.keys`,
IN for those two functions and for `%Object.prototype%`, A3, `WS`,
`OP` of B42 for `in` at a key that is not own, `NC` of B40 for a
Number key or a Number literal list index that the language does not
fix, and the allocation premise of LLP 0126 B3 for the string of a
key and the key list. For B42, the
premises of the lift that it carries, with code of `PB` that can make
the reads of B42 under its `T`, IN, A3, `WS`, `OP`, `NC` of B40 for a
Number key that the language does not fix, and the allocation premise
of LLP 0126 B3 for the string of a key. For B43, the premises of the
lift that it carries, with code of `PB` that can make the reads of
B43 under its `T`, SG of B2 item 3 with the global `Object` for code
that calls `Object.values`, IN for that function, A3, `WS`, and the
allocation premise of LLP 0126 B3 for the value list, `NC` of B40 for
a Number literal index that the language does not fix, and no `OP`.
For B44, the premises of B43 with `Object.entries` for
`Object.values`, IN for the function `entries`, the allocation premise
for the entry list and its pairs, `NC` for a Number literal index that
the language does not fix, and no `OP`. For B45, the premises of the
lift that it carries, with code of `PB` that can make the reads of
B45 under its `T`, SG of B2 item 3 with the global `Object` for code
that calls `Object.getOwnPropertyNames` and with the global `Reflect`
for code that calls `Reflect.ownKeys`, IN for those two functions,
A3, `WS`, the allocation premise of LLP 0126 B3 for the list, `NC` of
B40 for a Number literal index that the language does not fix, and no
`OP`. For the row of B5 for a dense array, `NC` for a Number literal
index that the language does not fix (B45 correction 1). For B46, the
premises of the row of B5 for a dense array or of the list that it
reads, and of the read that gives a read scalar operand, with code of
`PB` that can make the reads of B46 under its `T`, `NC` of B40 for a
Number literal list element that the language does not fix, the
allocation premise of LLP 0126 B3 for the string of a key, and no
`OP`. For the row `x.k` of B5 and for B27, `OP` for each key at which
a read reaches `%Object.prototype%`.

**Open tree comparison.** The proposed transfer targets equality of sampled host observations, as LLP 0111 B5 defines them, between two completed schedules. The Flight half of the
render service premise of LLP 0111 B5 is an obligation for the admitted
chunks (B3). No React work runs inside a Flight client step (`RJ`),
and the React registrations change neither `Π` nor the completed
observation (`EX`). For the hint-free standalone roots `SR` of
LLPs 0150–0154 under `ΠS`, B11 explains the corresponding open source transfer, with root acquisition and root delivery described
from the pinned client and no model result as a premise. For the
inputs `SRH` with admitted hints it describes the proposed transfer for the container: the hint path does no React work, touches no chunk and
writes outside the container (`RJ-H`), and the later React listeners
of the new elements are inert (`RL`). B12 describes the proposed transfer
for the standalone roots `SU` of LLP 0126 and, for the container, for
the inputs `SUH` of LLPs 0143–0144. B13 describes the proposed transfer for the hint-free
roots `SW` of LLPs 0145 and 0147–0149 and, for the container, for
their inputs `SWH` with admitted hints. B14 describes the proposed transfer of B8
for the standalone Blob roots `SB` of LLPs 0127–0128, with eager, late
and deferred grants. B15 describes the proposed transfer for the successful standalone
roots `SX` of LLP 0130 under `ΠX`, with two readers and calls past the
terminal. B16 describes the proposed transfer for `D` under a program of `ΠL`, with
staggered calls and demand from returning listeners, and one render
input captured in `f0`. B17 describes the proposed transfer under a program of `ΠN`, with
`await` and `for await` nodes that run only in promise jobs. B18
describes the proposed transfer of B11–B13 under a direct program of `ΠL` or
`ΠN`, for the container with admitted hints, with no equality at a
node other than `f0`. B19 describes the proposed transfer of B8 for the joint
single-shot roots of LLP 0156 B1 under a direct program, under the
premises of that LLP. B20 describes the proposed transfer for the container for the inputs
`SJH` with admitted hints before the first suspension, with no claim
on host effects. B21 describes the proposed transfer for the container for the mixed inputs
`MH` with such hints, under `Π`, `ΠL` and `ΠN`, with no claim on host
effects and no claim of membership in `D`. B22 describes the same proposed comparison for the
mixed inputs `MXH` with `X` readers, with relation 3 of LLP 0157 B5
and the wrapper shape outside `≈`. B23 describes the same proposed comparison for the mixed
inputs `MBH` with Blob leaves, under SI, with eager, late and deferred
grants and each Blob compared by its size and type. B24 gives the same
for the classes of LLP 0156 B15, with one field or several Blob leaves
in one return. B25 gives the same for `MRFH` of LLP 0156 B16, with
Blobs, Maps, Sets and Promises at any depth of fresh trees, the root
grant eager or deferred to a Blob row, and each grant on a Promise of a
tree eager, late or deferred. B26 describes the proposed transfer of B8, B16 and
B17 for the inputs of `MRL` in `D`, and the proposed B25 transfer for the container for `MRLH` of LLP 0156 B17, with each long text compared by
its code units. B27 describes the same proposed comparison for the inputs of `MRU` in `D` and
for `MRUH` of LLP 0156 B18, with `undefined` compared by SameValue and
each deleted record field absent in both runs, where a read at its key
reads the unmodified `%Object.prototype%` of each run under `OP` of
B42, not always `undefined`. B28 describes the same proposed comparison for the inputs of `MRS` in
`D` and for `MRSH` of LLP 0156 B19, with each special number compared
by SameValue, and each comparison with a literal and each `String(n)`
the same in both runs. B29 describes the same proposed comparison for the inputs of `MRK` in
`D` and for `MRKH` of LLP 0156 B20, with each decoded Map and Set of
the same size, with the same keys and members in the same order, each
special-number key and member compared by SameValue, and no lookup
declared. B30 describes the proposed transfer of B8, B16 and B17 for `D`, and of
B21–B29 for the container, with code that also calls `m.get(k)`,
`m.has(k)` or `s.has(k)` on a decoded collection with an argument of
B30 item 2: each `has` gives the same boolean and each
`get` corresponding values, with no claim that `get` tells a missing
key from an `undefined` value. B31 describes the proposed transfer of B8, B16,
B17 and B30 for the inputs of `MRI` in `D`, and of B29 and B30 for the
container for `MRIH` of LLP 0156 B21, with each BigInt compared by
SameValue, read only by the kind tests, `===` and `!==` with a literal
and as a lookup argument that matches no key or member, and never
text. B32 describes the proposed transfer of B8, B16, B17 and B30 for the inputs
of `MRG` in `D`, and of B30 and B31 for the container for `MRGH` of
LLP 0156 B22, with each decoded Map and Set of the same size, with the
same keys and members in the same order, each BigInt key and member
compared by SameValue, each lookup with a BigInt argument giving the
same result in both runs, and no BigInt key as text or as the key of
an element. With B32 Part 3 each comparison of a scalar with a literal
by any of the eight operators gives the same result in both runs, a
BigInt scalar included. B33 describes the proposed transfer of B8, B16, B17 and
B30 for the inputs of `MRI` and `MRG` in `D`, and of B31 and B32 for
the container for `MRIH` and `MRGH`, with code that also shows a
BigInt from a declared read as its decimal text by `String(x)`, a
substitution of an untagged template or `+` with a text operand, a
BigInt key or member included: each such text is the same string in
both runs, with no claim that the texts of values of different types
are distinct. This widens the reads of B31 and B32, which declare no
text. B34 describes the proposed transfer of B8, B16 and B17 for `D`, of the
direct carries, and, for the container, of the virtual carries, with
code that also
compares two read scalars by any of the eight operators: each such
comparison gives the same boolean in both runs, with no claim that it
tells negative zero from `+0` or `NaN` from itself, and no symbol or
object operand. B35 describes the proposed transfer of B8, B16 and B17 for `D`,
of the direct carries, and, for the container, of the virtual
carries, with code that also tests `x instanceof Date` and reads `getTime`, `valueOf`,
`toISOString` or a UTC getter of a decoded Date: each such read gives
the same number or string in both runs, with no claim on Date
identity, invalid Dates, setters, conversions or local-time and locale
reads. B36 describes the proposed transfer of B8, B16 and B17 for `D`, of `SU`
and `SJ`, and, for the container, of `SJH` and the virtual carries,
with code that also reads `t.length`, `t.byteLength` or an element
`t[i]` in bounds of a decoded typed array: each such read gives the
same Number or BigInt in both runs, with no claim on the buffer, the
offset or identity, on the authored element under another byte order,
or on writes, methods, an `ArrayBuffer` or a `DataView`. B37 proposes the same extent as B36, with code that also reads
`a.byteLength` of a decoded `ArrayBuffer`, `v.byteLength` of a
decoded `DataView`, or one of the ten getters of B37 of a decoded
`DataView` with a Number literal offset in bounds and a literal or
omitted byte order: each such read gives the same Number or BigInt in
both runs, independent of the byte order of either client, with no
claim on the buffer, the offset, identity, setters, `getFloat16`, an
operand that is not a literal or the value that the producer meant.
B38 describes the proposed transfer in the same extents, with code that also
reads `t[x]` or a getter `v.g(x)` with a read scalar `x`, under the
`T` of B38 for each operator: each such read gives the same Number or
BigInt in both runs, with no claim on a key or an offset that fails
that `T` or on a BigInt offset. B39 describes the proposed transfer in the same
extents, with code that also passes a read scalar byte order to one
of the eight getters with more than one byte, or reads `t[x]` with a
canonical key that passes the gate of B39 item 2 and is not a valid
integer index: such a getter
gives the same Number or BigInt, and such an element read gives
`undefined`, in both runs, with no claim on a key that is not
canonical, or not fixed without `NC`, or on the prototype chain. B40 limits these proposed comparisons to code with a numeric conversion that the
language does not fix only under `NC`. B41 describes the proposed transfer of B8,
B16 and B17 for `D`, and in the extents that it states for the direct
and the virtual carries, with code that also reads `k in x` or
`Object.hasOwn(x, k)` of a decoded plain record with a literal or read
scalar key, or `Object.keys(x)` of an ordered record with the length
and the elements of its list: each presence read gives the same
boolean, and each list has the same strings in the same order, in both
runs, with no claim on the own keys of `%Object.prototype%`, on an
authored `undefined` field (R-087) or on a value read with a computed
key, and with `OP` of B42 for `in` at a key that is not own. B42
describes the proposed transfer of B8, B16 and B17 for `D`, and in the extents
that it states for the direct and the virtual carries, with code that
also reads `x[k]` of a decoded plain record with a key operand of B41
that is own or missing: each read gives corresponding values for an
own key and `undefined` for a missing key, in both runs, under `OP`,
with no claim on an inherited value, on a shared realm or on SameValue
intrinsics of two runs. B43 describes the proposed transfer of B8, B16 and B17 for
`D`, and in the extents that it states for the direct and the virtual
carries, with code that also reads `Object.values(x)` of an ordered
record with the length and the elements of its list: each list has
the same length and corresponding decoded values in the same order,
in both runs, with no claim on the identity of a list, on its methods
or on an authored `undefined` field (R-087). B44 describes the proposed transfer
of B8, B16 and B17 for `D`, and in the extents that it states for the
direct and the virtual carries, with code that also reads
`Object.entries(x)` of an ordered record with the length of its list
and the key and the value of its pairs: each list has the same length,
and the pairs at one place have the same key and corresponding decoded
values, in the same order, in both runs, with no claim on the identity
of a list or a pair, on their methods, on a destructuring or on an
authored `undefined` field (R-087). B45 describes the proposed transfer of B8,
B16 and B17 for `D`, and in the extents that it states for the direct
and the virtual carries, with code that also reads
`Object.getOwnPropertyNames(x)` or `Reflect.ownKeys(x)` of an ordered
record with the length and the elements of its list: each list has
the strings of `Object.keys(x)` in the same order, the same in both
runs, with no claim on descriptors, symbols, the prototype, the
identity of a list or an authored `undefined` field (R-087). B46 describes the proposed transfer of B8, B16 and B17 for `D`, and in the extents that it
states for the direct and the virtual carries, with code that also
reads an element of a dense array or of a list of B41 or B43–B45 with
an index that is a read scalar or a literal-list element and that `T`
checks: each read gives the element at the same index in both runs,
with no claim on an index that fails `T`. The proposed renderer comparison assumes completed decoded equality for `Π`, `ΠL` and `ΠN`. The family LLPs describe that separate obligation.

**Exclusions.** Renderers that retain delivery or reveal history are
outside `PB`, as Q61 and R-088 require. B10 lists the other
exclusions. The list is not complete.

## Sources

- [LLP 0111](0111-flight-quiescent-render.explainer.md) B1–B5 give the
  abstract rule and the per-boundary commit argument.
- [LLP 0159](0159-flight-blob-root-fields.explainer.md) B4, B6, B7 and
  B19, [LLP 0156](0156-flight-multiple-iterator-fields.explainer.md)
  B6 and B10, [LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
  B5, B7 and B12, [LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md)
  B7 and [LLP 0155](0155-flight-iterator-surplus-next.explainer.md) B5
  give the completed observation.
- LLP 0126 B2, LLP 0143 B6, LLP 0144 B1, LLP 0150 B2,
  [LLP 0151](0151-flight-iterator-record-yields.explainer.md) B1–B4,
  B7 and B8, LLP 0152–0154 B2–B4 and B7, LLP 0155 B1–B6 and B9, and
  LLP 0160 B1–B4 give the word, the outcomes, the parse forms and the
  site delivery of B11. LLP 0148 B2 item 9 gives the row tags of the
  ledger step at EOF.
- `Source packages/react-client/src/ReactFlightClient.js:546@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6079@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`
  give the root acquisition of B11.
  `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:365@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`
  give its root delivery.
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:94@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`
  make chunk 0.
  `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:969@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`
  give the EOF sweep.
  `Source packages/react-client/src/ReactFlightClient.js:6013@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4405@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`,
  `Source packages/react-client/src/forks/ReactFlightClientConfig.dom-node.js:19@f732f2ad70f3`
  and `Source packages/react-dom-bindings/src/shared/ReactFlightClientConfigDOM.js:19@f732f2ad70f3`
  dispatch a hint row to React DOM.
  `Source packages/react-dom/src/ReactDOMSharedInternals.js:34@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5198@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5243@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:6095@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/client/escapeSelectorAttributeValueInsideDoubleQuotes.js:15@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/client/ReactDOMComponentTree.js:360@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/client/ReactDOMComponent.js:1403@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5631@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5945@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberBeginWork.js:1983@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberCommitWork.js:4765@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberCompleteWork.js:598@f732f2ad70f3`
  and `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2862@f732f2ad70f3`
  give the hint path of `RJ-H` and the hoistable reads.
  `Source packages/react-reconciler/src/ReactFiberMutationTracking.js:45@f732f2ad70f3`,
  `Source packages/shared/ReactFeatureFlags.js:103@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberCommitWork.js:2297@f732f2ad70f3`
  and `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3602@f732f2ad70f3`
  give the mutation tracking of the hint path and its reset.
  `Source packages/react-dom-bindings/src/events/DOMPluginEventSystem.js:346@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/events/ReactDOMEventListener.js:94@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/client/ReactDOMComponentTree.js:136@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/events/DOMPluginEventSystem.js:589@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/events/EventSystemFlags.js:26@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/events/plugins/SimpleEventPlugin.js:61@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/events/plugins/ScrollEndEventPlugin.js:123@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1831@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/events/ReactDOMUpdateBatching.js:46@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/events/ReactDOMControlledComponent.js:55@f732f2ad70f3`
  and `Source packages/react-dom-bindings/src/events/plugins/ChangeEventPlugin.js:48@f732f2ad70f3`
  give the event path of `RL`.
  `Source packages/react-client/src/ReactFlightClient.js:4466@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4445@f732f2ad70f3`
  give the ledger step of the EOF sweep.
- LLP 0142 B1, B2, B8 and B9, LLP 0143 B6, B7 and B9, and LLP 0144 B1,
  B5 and B6 give the admitted hint sites, the dispatch list and the
  word of `SRH`.
- LLP 0126 B1–B4, LLP 0156 B1, B3, B9, B10 and B12, LLP 0155 B2–B5,
  LLP 0160 B1–B4 and LLP 0141 B8 give the inputs, the ledger flag
  bridge, the word, the outcomes and the site delivery of `SU` in B12.
  LLP 0143 B1, B2, B6, B7 and B9, the Boundary contract of LLP 0143,
  LLP 0144 B1, B4 and B5, and LLP 0148 B2 give the carry to `SUH`.
  `Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:5484@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`
  give the definitions, the direct items and the empty `C` of B12.
- LLP 0145 B2–B7, LLP 0146 B1, B5–B7, LLP 0147 B2–B7, LLP 0148 B2–B9,
  LLP 0149 B2–B8 and the Boundary contracts of LLPs 0145 and
  0147–0149 give the return blocks, the writer readiness, the
  outcomes, the ledger bridge and the erasure of B13. LLP 0143 B2 and
  B6, LLP 0144 B4 and LLP 0156 B12 give the composition with field `h`,
  the re-split, the generator calls and the ledger premise that B12
  and B13 compare. LLP 0112 B7 gives the Node request-storage
  premises that LLP 0156 B12 takes. LLP 0126 B3–B4, LLP 0135 and
  LLP 0141 B11 give the service that B12 and B13 read as SV.
- [LLP 0127](0127-flight-iterator-blob-return.explainer.md) B1–B5,
  [LLP 0128](0128-flight-iterator-blob-yields.explainer.md) B1–B5,
  LLP 0156 B1 and B10, LLP 0157 B1, LLP 0158 B1, B6–B9 and B12–B13,
  LLP 0159 B1 and B19, LLP 0160 B1, B3 and B4, and LLP 0161 B1 give
  the inputs, the membership in `D`, the flag bridge, the word, the
  grants and the EOF facts of B14.
  `Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`
  give the Blob marker, its construction, the lookup of `b` and the
  part rows.
- `Source packages/shared/ReactFeatureFlags.js:111@f732f2ad70f3` and
  `Source packages/react-dom-bindings/src/events/getEventTarget.js:17@f732f2ad70f3`
  give the scroll end plugin flag and the event target reads of `RL`.
- [LLP 0160](0160-flight-iterator-callback-delivery.explainer.md) B2–B4
  and B11 and [LLP 0161](0161-flight-chunk-callback-delivery.explainer.md)
  B3–B5 and B11 give delivery and the write sites.
- LLP 0159 B6 and B15, LLP 0158 B6, LLP 0160 B2, B4 and B6, and
  LLP 0161 B3, B7 and B8 give the list lemmas, the parse forms and the
  grant kinds that `EX` uses. LLP 0155 B7, LLP 0156 B6 and LLP 0157 B4
  give the site law.
- `Source packages/react-reconciler/src/ReactFiberAsyncAction.js:126@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberHooks.js:1856@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberHooks.js:2306@f732f2ad70f3`
  and `Source packages/react-reconciler/src/ReactFiberHooks.js:2342@f732f2ad70f3`
  are the other writes that the `RW` search of the reconciler finds.
  `Source packages/react/src/ReactLazy.js:127@f732f2ad70f3` and
  `Source packages/react/src/ReactChildren.js:119@f732f2ad70f3` are
  writes to a thenable outside that search.
- `Source packages/shared/noop.js:10@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2809@f732f2ad70f3`,
  `Source packages/react-dom/src/client/ReactDOMRoot.js:107@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberReconciler.js:347@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:957@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:114@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:229@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:470@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:620@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:866@f732f2ad70f3`
  and `Source packages/scheduler/src/forks/Scheduler.js:531@f732f2ad70f3`
  put React render work in jobs (`RJ`).
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1800@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1863@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1894@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/events/ReactDOMUpdateBatching.js:41@f732f2ad70f3`
  and `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5212@f732f2ad70f3`
  are other entry points of sync work that the `RJ` search finds.
- `Source packages/react-reconciler/src/ReactFiberThenable.js:122@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberThenable.js:217@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberThenable.js:251@f732f2ad70f3`
  and `Source packages/react-reconciler/src/ReactFiberThenable.js:302@f732f2ad70f3`
  are the reads and registrations of `use`.
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2824@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4916@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4969@f732f2ad70f3`
  and `Source packages/react-reconciler/src/ReactFiberCommitWork.js:1909@f732f2ad70f3`
  register the work loop, ping and retry listeners.
- `Source packages/react-reconciler/src/ReactFiberCommitHostEffects.js:256@f732f2ad70f3`
  and `Source packages/react-reconciler/src/ReactFiberCommitHostEffects.js:268@f732f2ad70f3`
  find the host parent and the placement anchor.
- `Source packages/react-dom-bindings/src/client/ReactDOMComponent.js:1095@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:4938@f732f2ad70f3`
  and `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:6341@f732f2ad70f3`
  classify the admitted tags.
- `Source packages/react-client/src/ReactFlightClient.js:178@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:309@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2221@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2928@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3341@f732f2ad70f3`
  are the chunk fields, the reference writes and the development
  accessor.
- [LLP 0130](0130-flight-repeatable-iterator.explainer.md) B1–B5,
  LLP 0157 B1, B4, B5, B8 and B12, LLP 0158 B12 and LLP 0160 B11 give
  the inputs, readers, identity relations and site delivery of B15.
  `Source packages/react-client/src/ReactFlightClient.js:6075@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`
  give the stored iterable and its factory.
- LLP 0156 B1 item 4, LLP 0157 B1 item 5, B4, B5 and B7, LLP 0130 B1,
  LLP 0155 B1 P3 and P8, LLP 0160 B2 L1 and L5, B3, B4, B6 and B7, and
  LLP 0161 B4 (W) and B5 give the program class, the grant points,
  the site law in callbacks and the delivery of B16.
- `Source packages/react-client/src/ReactFlightClient.js:4077@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4082@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:404@f732f2ad70f3`
  give the async-iterator method, the iterator with no `return`, the
  factory and the `then` that an `await` reads in B17. LLP 0110 B4,
  LLP 0141 B7 and B9, LLP 0155 B4, B5 and B7 and LLP 0160 B5 give the
  serial drain, the path-N registration, the outcome law and the
  order facts of B17.
- LLP 0155 B1 and B4–B7, LLP 0160 B1 and B3–B7, LLP 0143 B1 and B6,
  `Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`
  give the outcome of each ordinal, the delivery in callbacks and
  jobs, the consumer premise, the re-split and the calls after EOF of
  B18. `Source packages/react-client/src/ReactFlightClient.js:368@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`
  give the calls of a resolve function that B17 item 1 reads.
- [LLP 0156](0156-flight-multiple-iterator-fields.explainer.md) B1–B7,
  B9 and its Boundary contract, LLP 0126 B1 and B4, LLP 0148 B2,
  LLP 0155 B4–B7 and LLP 0160 B1 item 2 and B3–B7 give the inputs, the
  server facts, the controllers, the outcomes and the site delivery of
  B19. LLP 0156 B10 and B12, LLP 0157 B1 and LLP 0158 B1 give the
  bridges that B19 does not have for other joint roots. LLP 0156 B13
  gives the hint inventory and the re-split of `KH`, and LLP 0143 B6
  the re-split and the preserved observations that B20 extends to
  `k` handles in `ST-J`. LLP 0156 B14 gives the hint inventory of the
  mixed roots that the limits of B20 name.
- LLP 0156 B10, B12 and B14, LLP 0134 B5 and B8, LLP 0133, LLP 0143
  B6, LLP 0159 B6, LLP 0160 B2–B7 and LLP 0161 B1–B7 and B11 give the
  inputs, the server inventory, the import rows, the re-split, the
  root forms and the client lemmas of B21.
  `Source packages/react-server/src/ReactFlightServer.js:6203@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4103@f732f2ad70f3`
  give the import row, and
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`
  the fill, the revival order and the references of `ST-M`.
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`
  gives the sweep entry of B18 step 3.
- LLP 0157 B1–B6 and B8, LLP 0130 B4 and B5, LLP 0156 B14 and
  LLP 0160 B1 item 3 and B2–B7 give the inputs, the server inventory,
  the controllers, the identity relations, the retained cells and the
  site delivery of B22.
  `Source packages/react-client/src/ReactFlightClient.js:6074@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3906@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4135@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4176@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:4182@f732f2ad70f3`
  give the start, the factory, the `next()` call, the fills, the close
  loop and the inert error routing of `ST-X`.
  `Source packages/react-client/src/ReactFlightClient.js:4225@f732f2ad70f3`
  gives the argument at line 4228 of that file, and
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6609@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1563@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:1557@f732f2ad70f3`
  the blocked fill and the EOF path of B22.
  `Source packages/react-client/src/ReactFlightClient.js:5484@f732f2ad70f3`
  gives the binary values of B21.
- LLP 0158 B1–B9, LLP 0127 B3–B5, LLP 0128 B3–B5, LLP 0156 B14 and
  LLP 0160 B1 item 4, B3 and B4 give the inputs, the server inventory,
  the Blob rows, the holders, the deferred grants, SI and the service
  of B23.
  `Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:5484@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:952@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:944@f732f2ad70f3`
  give the definitions;
  `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
  the model at `b`;
  `Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2357@f732f2ad70f3`
  the marker and the waits;
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`
  the releases, the holder grants and the blocked fill; and
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1553@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:1557@f732f2ad70f3`
  the EOF sweep of `ST-B`. `Source packages/react-server/src/ReactFlightServer.js:5120@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:5880@f732f2ad70f3`
  give the `o` part rows, and `Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`
  the late read of the part views that SIP covers.
- `Source packages/react-client/src/ReactFlightClient.js:6285@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6325@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6339@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:5461@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:5992@f732f2ad70f3`
  give the reads of a row at its completion that SIR covers, and
  `Source packages/react-client/src/ReactFlightClient.js:5880@f732f2ad70f3`
  the view that an `o` row keeps.
- `Source packages/react-client/src/ReactFlightClient.js:1002@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1019@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4216@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3096@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:1996@f732f2ad70f3`
  give the conditional in-place fill of B22 and the `PENDING_WEAK` arm
  that no cell reaches.
- LLP 0156 B15, LLP 0157 B12, LLP 0158 B12–B14 and LLP 0160 B11 give
  the inputs, the server inventory and the client lemmas of B24.
  `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1205@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2360@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2273@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`
  give the exact count for several Blob leaves in one return.
- LLP 0156 B16 and LLP 0159 B5, B6, B9, B12–B17 and B19 give the
  inputs, the server inventory and the client lemmas of B25.
  `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3082@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`
  give the rows at `L`, `q` and `b`, the holder parses and the release
  chain of `ST-F`, and
  `Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2898@f732f2ad70f3`
  the constructions.
- LLP 0156 B17, LLP 0159 B20 and LLP 0161 B13 give the inputs, the
  server inventory and the text chunks of B26.
- LLP 0156 B18, LLP 0159 B21 and LLP 0161 B14 give the inputs, the
  server inventory and the `undefined` slots of B27.
  `Source packages/react-client/src/ReactFlightClient.js:3243@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6551@f732f2ad70f3`
  decode the marker and delete an `undefined` record field.
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1553@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1557@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`
  give the EOF sweep and the error chunk for a missing ID after close.
- LLP 0156 B19, LLP 0159 B22 and LLP 0161 B15 give the inputs, the
  server inventory and the special numbers of B28.
  `Source packages/react-client/src/ReactFlightClient.js:3227@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`
  decode a special number and write it back to a record field.
- LLP 0156 B20, LLP 0159 B23 and LLP 0161 B16 give the inputs, the
  server inventory and the keys and members of B29.
- `Source packages/react-client/src/ReactFlightClient.js:2891@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:2898@f732f2ad70f3`
  make each decoded Map and Set of B30. The ECMAScript specification,
  2025 edition and current draft, gives `Map.prototype.get`,
  `Map.prototype.has`, `Set.prototype.has`,
  `CanonicalizeKeyedCollectionKey`, `SameValue`, the writers of
  `[[MapData]]` and `[[SetData]]`, and for the arguments the Number
  type, `Number::toString`, `ToString`, `ToPrimitive`,
  `ApplyStringOrNumericBinaryOperator`, `IsStrictlyEqual` and
  `typeof`.
- LLP 0156 B21, LLP 0159 B24 and LLP 0161 B17 give the inputs, the
  server inventory and the BigInt values of B31.
  `Source packages/react-server/src/ReactFlightServer.js:5377@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4095@f732f2ad70f3`
  write the decimal marker, and
  `Source packages/react-client/src/ReactFlightClient.js:3252@f732f2ad70f3`
  decodes it. The ECMAScript specification, 2025 edition and current
  draft, gives `IsLooselyEqual`, `IsLessThan`, `StringToBigInt`,
  `BigInt::equal`, `ApplyStringOrNumericBinaryOperator` and the
  evaluation of a template literal for B2 item 7, B5 and B30 fact 7.
- LLP 0156 B22, LLP 0159 B25 and LLP 0161 B18 give the inputs, the
  server inventory and the BigInt keys and members of B32. The
  ECMAScript specification, 2025 edition and current draft, gives
  `CanonicalizeKeyedCollectionKey`, `SameValue`, `Map.prototype.set`,
  `Set.prototype.add`, `Map.prototype.get`, `Map.prototype.has` and
  `Set.prototype.has` for Part 1, and the evaluation of the equality
  and relational operators, `IsLooselyEqual`, `IsLessThan`,
  `ToNumeric`, `ToNumber`, `StringToBigInt`, `BigInt::lessThan` and
  `BigInt::equal` for Part 3 and B30 fact 7. It gives the evaluation of
  a tagged template for B2 item 7.
- LLP 0159 B24 and B25 and LLP 0126 B3 give the BigInts, their decimal
  text and the allocation premise of B33. The ECMAScript
  specification, 2025 edition and current draft, gives `ToString`,
  `BigInt::toString`, the `String` function, the evaluation of a
  substitution template, `ApplyStringOrNumericBinaryOperator`,
  `ToPrimitive`, the attributes of the properties of the global object
  and the bound on the length of a string for B33, and the evaluation
  of the relational operators for B30 fact 7. It gives the global
  bindings `Array` and `String`, `Array.isArray` and the attributes of
  the properties of the global object for SG of B2 item 3.
- LLP 0107 and LLP 0159 B20–B25 give the read scalars of B34, and
  LLP 0133 the registry symbols that B34 leaves outside. The ECMAScript
  specification, 2025 edition and current draft, gives the evaluation
  of the equality and relational operators, `IsStrictlyEqual`,
  `IsLooselyEqual`, `IsLessThan`, `ToPrimitive`, `ToNumeric`,
  `ToNumber`, `StringToNumber`, `StringToBigInt`, `Number::equal`,
  `Number::lessThan`, `BigInt::equal` and `BigInt::lessThan` for B34.
  LLP 0126 B3 gives the allocation premise of B2 item 8 and B34.
- LLP 0133 B1 and B4, LLP 0134 and LLP 0156 B10 and B12 give the
  valid Dates of the ordinary part of B35, their slots and their kind
  and time value in `≈`, and LLP 0126 B1, LLP 0145, LLP 0147,
  LLP 0156 B1 and B10, LLP 0157 B1 and LLP 0158 B1 the positions that
  hold no Date.
  `Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`
  makes each decoded Date, and
  `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`
  returns it to its slot. The ECMAScript specification, 2025 edition
  and current draft, gives the time values, `TimeClip`, the Date Time
  String Format with expanded years, `Date.parse`, the `Date`
  constructor, the properties of Date instances and of
  `%Date.prototype%`, the writers of `[[DateValue]]`, `getTime`,
  `valueOf`, `toISOString`, the UTC getters, `LocalTime`, the local
  getters, `toString`, `Date.prototype[Symbol.toPrimitive]`,
  `InstanceofOperator`, `OrdinaryHasInstance`,
  `Function.prototype[Symbol.hasInstance]`, `Date.prototype` and the
  global `Date` for B35 and SG of B2 item 3.
- LLP 0107 (Boundary contract and Model), LLP 0097 B1 and its Model,
  LLP 0117 (Boundary contract), LLP 0126 B1 and B2, LLP 0134 B8,
  LLP 0156 B1 and LLP 0157 B1 give the typed arrays of B36, their
  positions and their kind and bytes in `≈`. LLP 0159 B19 and
  LLPs 0143–0145 and 0147–0154 give the positions that hold none.
  `Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`
  selects the constructor,
  `Source packages/react-client/src/ReactFlightClient.js:6285@f732f2ad70f3`
  makes the view of the input chunk,
  `Source packages/react-client/src/ReactFlightClient.js:5880@f732f2ad70f3`
  and
  `Source packages/react-client/src/ReactFlightClient.js:5461@f732f2ad70f3`
  give the `Uint8Array` value or its copy,
  `Source packages/react-client/src/ReactFlightClient.js:5484@f732f2ad70f3`
  gives the other kinds with no byte-order conversion, and
  `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`
  puts the view in its chunk or controller. The ECMAScript
  specification, 2025 edition and current draft, gives the typed-array
  constructors and element types, `TypedArrayCreate`,
  `AllocateTypedArray`, `InitializeTypedArrayFromArrayBuffer`, the
  typed-array `[[Get]]` and `[[GetOwnProperty]]`, `ToPropertyKey`,
  `CanonicalNumericIndexString`, `TypedArrayGetElement`,
  `IsValidIntegerIndex`, `IsTypedArrayOutOfBounds`, `TypedArrayLength`,
  `TypedArrayByteLength`, the getters of `length` and `byteLength` of
  `%TypedArray.prototype%`, the prototypes of the kinds,
  `GetValueFromBuffer`, `RawBytesToNumeric`, the `[[LittleEndian]]`
  field of the Agent Record, `DetachArrayBuffer`, `transfer`, `resize`
  and the attributes of clause 18 for B36.
- LLP 0097 (Model) and LLP 0107 give the `ArrayBuffer` and `DataView`
  rows of B37 and their kind and bytes in `≈`, at the positions of
  B36. `Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`
  copies an `ArrayBuffer` row by
  `Source packages/react-client/src/ReactFlightClient.js:5461@f732f2ad70f3`
  and gives a `DataView` row to
  `Source packages/react-client/src/ReactFlightClient.js:5484@f732f2ad70f3`,
  and `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`
  puts the value in its chunk or controller. The ECMAScript
  specification, 2025 edition and current draft, gives
  `AllocateTypedArrayBuffer`, `AllocateArrayBuffer`, the `DataView`
  constructor, the `prototype` properties of `ArrayBuffer` and
  `DataView`, the getters of `byteLength` of `%ArrayBuffer.prototype%`
  and `%DataView.prototype%`, `IsViewOutOfBounds`,
  `GetViewByteLength`, the getters of `%DataView.prototype%`,
  `GetViewValue`, `ToIndex`, `ToBoolean`, `GetValueFromBuffer`,
  `RawBytesToNumeric` and the attributes of clause 18 for B37.
- The ECMAScript specification, 2025 edition and current draft, gives
  `EvaluatePropertyAccessWithExpressionKey`, `GetValue`,
  `ToPropertyKey`, `ToPrimitive`, `ToString`, `Number::toString`,
  `BigInt::toString`, `CanonicalNumericIndexString`, the typed-array
  `[[Get]]`, `IsValidIntegerIndex`, `TypedArrayGetElement`,
  `ArgumentListEvaluation`, the getters of `%DataView.prototype%`,
  `GetViewValue`, `ToIndex`, `ToIntegerOrInfinity`, `ToNumber`,
  `StringToNumber` and the numeric literals with `NumericValue` for
  B38 and the corrected offset literal of B37.
- The ECMAScript specification, 2025 edition and current draft, gives
  the getters of `%DataView.prototype%`, `ArgumentListEvaluation`,
  `GetViewValue`, `ToBoolean` with Annex B.3.6.1,
  `CanonicalNumericIndexString`, the typed-array `[[Get]]`,
  `TypedArrayGetElement`, `IsValidIntegerIndex`, `StringToNumber`,
  `RoundMVResult`, `Number::toString` with its notes and
  `BigInt::toString` for B39 and the corrections of B38.
- The ECMAScript specification, 2025 edition and current draft, gives
  the Number value `𝔽`, `NumericValue`, `StringToNumber`,
  `StringNumericValue`, `RoundMVResult`, the definition of
  implementation-defined, `Number::toString` with its notes,
  `ToIndex`, `ToIntegerOrInfinity`, `ArgumentListEvaluation`,
  `JSON.parse` with `ParseJSON`, and `SerializeJSONProperty` for B40.
  For the scope of B40,
  `Source packages/react-server/src/ReactFlightServer.js:4061@f732f2ad70f3`
  keeps a finite Number, and
  `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`
  parses a row.
- The ECMAScript specification, 2025 edition and current draft, gives
  `IsLooselyEqual` and `IsLessThan` for the corrected F6 of B40, and
  the Number value `𝔽` with its rule for negative zero for fact 1 of
  B40.
- `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`
  parses a row with `JSON.parse`, and
  `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6551@f732f2ad70f3`
  write back or delete each field of a plain record for B41. The
  ECMAScript specification, 2025 edition and current draft, gives the
  `in` operator, `ToPropertyKey`, `ToPrimitive`, `ToString`,
  `HasProperty`, `OrdinaryHasProperty`, `HasOwnProperty`,
  `Object.hasOwn`, `ToObject`, `Object.keys`,
  `EnumerableOwnProperties`, `OrdinaryOwnPropertyKeys`, the array
  index, `CanonicalNumericIndexString`, `OrdinaryGetOwnProperty`,
  `CreateArrayFromList`, the evaluation of an object literal,
  `JSON.parse`, `OrdinarySet`, `OrdinaryDelete`, the properties of
  `%Object.prototype%` and the conformance clause for B41.
- `Source packages/react-client/src/ReactFlightClient.js:6544@f732f2ad70f3`
  deletes an own key `__proto__` of a parsed record for B42. The
  ECMAScript specification, 2025 edition and current draft, gives
  property access with an expression key,
  `EvaluatePropertyAccessWithExpressionKey`, `GetValue`, the `[[Get]]`
  of an ordinary object with `OrdinaryGet`, `ParseJSON`, the early
  errors and `PropertyDefinitionEvaluation` of an object literal,
  `CreateDataProperty`, `OrdinarySetWithOwnDescriptor`, realms,
  built-in function objects, the standard built-in objects, the
  properties of `%Function.prototype%` and of the `Object` constructor,
  `Object.prototype.__proto__` and the legacy accessor methods, the
  `typeof` operator, `IsArray`, `InstanceofOperator` and
  `OrdinaryHasInstance` for B42.
- `Source packages/react-client/src/ReactFlightClient.js:6542@f732f2ad70f3`
  walks the own keys of a parsed record with `for…in` and an own
  check, and
  `Source packages/react-client/src/ReactFlightClient.js:6548@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6551@f732f2ad70f3`
  keep or delete each key in place, for B41–B44. The ECMAScript
  specification, 2025 edition and current draft, gives `Object.values`,
  `EnumerableOwnProperties`, `Get`, `OrdinaryGet`,
  `OrdinaryOwnPropertyKeys`, `CreateArrayFromList`, `ArrayCreate`,
  the Array exotic objects with their `[[DefineOwnProperty]]`, the
  `length` of an Array instance, the `typeof` operator,
  `IsLooselyEqual` and the `[[IsHTMLDDA]]` internal slot for B43, and
  `Object.entries`, `EnumerableOwnProperties` with the kind
  `key+value`, `EvaluatePropertyAccessWithExpressionKey`, `GetValue`,
  `ToPropertyKey`, `NumericValue` and `RoundMVResult` for B44.
- `Source packages/react-client/src/ReactFlightClient.js:6530@f732f2ad70f3`
  writes each element of a parsed array back by index, with no
  deletion, for the row of B5 for a dense array (B45 correction 1) and
  for B46. The ECMAScript specification, 2025 edition and current
  draft, gives `Object.getOwnPropertyNames`, `GetOwnPropertyKeys`,
  `Reflect.ownKeys`, the `Reflect` object, the property attributes of
  clause 18, `OrdinaryOwnPropertyKeys`, `CreateDataProperty`,
  `OrdinarySetWithOwnDescriptor`,
  `ValidateAndApplyPropertyDescriptor`, `CreateArrayFromList`,
  `CanonicalNumericIndexString`, `BigInt::toString` and the Array
  exotic objects for B45.
- The ECMAScript specification, 2025 edition and current draft, gives
  the evaluation of an array literal with `ArrayAccumulation`,
  `JSON.parse`, `CreateArrayFromList`, the Array exotic objects and
  the `length` of an Array, `OrdinaryGet`,
  `EvaluatePropertyAccessWithExpressionKey`, `GetValue`,
  `ToPropertyKey`, `ToPrimitive`, `ToString`, `Number::toString` and
  `BigInt::toString` for B46.

## Invariants

Prose-only. The following obligations describe the open extension. For an input of `D` under `Π`, `ΠL` or `ΠN`, an input
of B11–B13 under a direct program of B18, an input of `SJ` under a
direct program of B19, an input of `SJH` under a direct program of
B20, or an input of `MH`, `MXH` or `MBH` under a program of B21, B22
or B23, of a class of B24 or of `MRFH` under a program of B25, or of
`MRLH` under a program of B26, of `MRUH` under a program of B27, of
`MRSH` under a program of B28, of `MRKH` under a program of B29, or
of `MRIH` under a program of B31, or of `MRGH` under a program of
B32,
and
code of `PB`, with the lookups of B30, the text of B33, the
comparisons of B34, the Date reads of B35, the typed-array reads of
B36, the reads of B37, B38 and B39, the presence and own-key
reads of B41, the value reads of B42, the value lists of B43, the
entry lists of B44, the own-key lists of B45 and the computed
indices of B46,
with `NC` of B40 for a
numeric conversion that the language does not fix and `OP` of B42 for
a read that reaches `%Object.prototype%`,
the proposed service invariant requires settled values at each
`use` and one notification with that value for each React
registration. It excludes React work inside a Flight client step
and program callbacks inside React work, and places path-N nodes in
Promise jobs. The proposed loop invariant fixes the call count of
each `ΠN` loop and requires React registrations to leave program calls
and outcomes unchanged. The proposed stability conditions retain
settled slots, Map and Set contents, typed-array and buffer lengths
and bytes under `TS`, and plain-record keys, order and prototype.
The proposed tree comparison concerns the derived trees committed by
two completed and render-serviced runs. Model below records the
checked profiles.

## Model

[LLP 0111 B1–B4](0111-flight-quiescent-render.explainer.md) owns the
abstract `FlightQuiescentRender` profiles for two, three and zero
slots. Both sides start with the same authored label, slot values and
context. Each independently publishes a permutation of the slots,
then `Complete` can mark receipt. The zero-slot profile enables
`Complete` immediately. `Render(i)` requires receipt on that side
and no prior commit. `FinalTree` checks each committed side and
`SameTree` checks after both commits. `Observations` checks the
projection after both receipts. Weak fairness of `Render(i)`
discharges `OwedRender` once that side has received. The model
supplies neither concrete decoding nor fairness of publication or
receipt. The history, identity and diagnostic controls expose
`SameTree` violations after both commits. Fixed arity loses a
slot in the three-slot profile. Removing render fairness leaves
an owed commit unserved.

`FlightDemandRender` checks separate finite compositions owned by
[LLP 0254](0254-flight-demand-render.explainer.md) (zero, mixed and hint),
[LLP 0267](0267-flight-record-yield-render.explainer.md) (three
record-yield profiles),
[LLP 0149 B14](0149-flight-iterator-record-long-fields.explainer.md#b14-compose-the-exact-three-call-programs-with-the-positional-renderer)
(three long-field profiles) and
[LLP 0269](0269-flight-text-yield-return-render.explainer.md) (three
direct-text and four record-yield return profiles). Dispatch is a
prefix advance. A request requires the root prefix, submission
requires the profile's capture count, and a registration may select
any captured ordinal after submission. A selected registration can
wait until its readiness prefix, or get its late grant when the site
is ready. For example, in the zero profile, issue all three calls
and submit at the root prefix, then register before the close. For
the late case, complete the word before the registration.
`ReadPrimaries` requires every captured site to be ready,
and `Commit` needs those reads. Weak fairness services the prefix,
demand, EOF, submission, reaction, reads and commit actions. There
is no fairness requirement to select a registration, and the
owed-grant check triggers only when the selected registration waits.
These checks do not exhaust concrete React registration lists,
renderer histories or the B20–B29 mixed-root transfers.

The lift to `D` and `PB`, including the frozen B30–B46 syntax,
remains open.

## Rulings

Q61 limits the lift to renderers that do not retain delivery history.
Q64 and Q65 each remain one exact counted FAIL. Q70 accepts the
recorded checked bounds and enrolled failures for Round 3 landing.
Q62 has no qualified pass, and general arrival-order coverage remains
open. This lift claims no Q60 cutoff. Q66 keeps the optional B30–B46
lifts frozen.

## Verification and completion

1. **Source explanation and open claims.** B3–B8 with the cited lines
   and LLPs. B30–B46 are frozen under Q66 and carry no checked guarantee. B11 with the
   cited lines and LLPs 0126, 0142–0144, 0148, 0151–0155 and 0160.
   B12 with the cited lines and LLPs 0126, 0141, 0143, 0144, 0148,
   0155, 0156 and 0160. B13 with B11, B12 and LLPs 0141 and
   0143–0149. B14 with the cited lines and LLPs 0126–0128 and
   0156–0161. B15 with the cited lines and LLPs 0126–0128, 0130 and
   0155–0161. B16 with B3–B8, B12, B14, B15 and LLPs 0130 and
   0155–0161. B17 with B16, the cited lines and LLPs 0110, 0130, 0141
   and 0155–0160. B18 with B11–B13, B16, B17, the cited lines and
   LLPs 0141, 0143, 0155 and 0160. B19 with B11–B13, B16–B18, the
   cited lines and LLPs 0126, 0148, 0155, 0156 and 0160. B20 with
   B11, B18, B19 and LLPs 0143, 0144, 0156 and 0160. B21 with B3,
   B4, B8, B11, B16, B17, B20, the cited lines and LLPs 0133, 0134,
   0143, 0155, 0156 and 0159–0161. B22 with B15–B17, B21, the cited
   lines and LLPs 0130, 0134, 0155–0157, 0160 and 0161. B23 with B14,
   B16, B17, B21, B22, the cited lines and LLPs 0127, 0128, 0130 and
   0155–0161. B24 with B21–B23, the cited lines and LLPs 0156–0158,
   0160 and 0161. B25 with B21–B24, the cited lines and LLPs 0127,
   0128, 0134 and 0156–0161. B26 with B1, B3–B8, B16, B17, B21 and
   B25, the cited lines and LLPs 0107, 0126, 0156, 0159 and 0161.
   B27 with B1, B3–B8, B16, B17, B21, B25 and B26, the cited lines and
   LLPs 0107, 0156, 0159 and 0161. B28 with B1–B8, B16, B17, B21 and
   B25–B27, the cited lines and LLPs 0107, 0156, 0159 and 0161. B29
   with B1–B8, B16, B17, B21 and B25–B28, the cited lines and LLPs
   0107, 0117, 0156, 0159 and 0161. B30 with B1–B8, B11–B29, the cited
   lines, the ECMAScript specification and LLPs 0107, 0117, 0126,
   0145, 0147–0156 and 0159–0161. B31 with B1–B8, B16, B17, B21 and
   B25–B30, the cited lines, the ECMAScript specification and LLPs
   0107, 0156, 0159 and 0161. B32 with B1–B8, B16, B17, B21 and
   B25–B31, the cited lines, the ECMAScript specification and LLPs
   0107, 0117, 0126, 0156, 0159 and 0161. B33 with B1–B8, B16, B17,
   B21 and B25–B32, the ECMAScript specification and LLPs 0126, 0156,
   0159 and 0161. B34 with B1–B8, B11–B33, the ECMAScript
   specification and LLPs 0107, 0126, 0133, 0156 and 0159. B35 with
   B1–B8, B11–B34, the cited lines, the ECMAScript specification and
   LLPs 0107, 0126, 0133, 0134, 0145, 0147 and 0156–0159. B36 with
   B1–B8, B11–B35, the cited lines, the ECMAScript specification and
   LLPs 0097, 0107, 0117, 0126, 0134, 0143–0145, 0147–0154, 0156,
   0157 and 0159. B37 with B1–B8, B11–B36, the cited lines, the
   ECMAScript specification and the LLPs of B36. B38 with B1–B8,
   B11–B37, the ECMAScript specification and the LLPs of B36. B39 with
   B1–B8, B11–B38, the ECMAScript specification and the LLPs of B36. B40
   with B1–B8, B11–B39, the cited lines and the ECMAScript
   specification, with its examples checked by exact rational
   arithmetic. B41 with B1–B8, B11–B40, the cited lines, the
   ECMAScript specification and LLPs 0107, 0126, 0156, 0157, 0159 and
   0161. B42 with B1–B8, B11–B41, the cited lines, the ECMAScript
   specification and the LLPs of B41. B43 with B1–B8, B11–B42, the
   cited lines, the ECMAScript specification and the LLPs of B41. B44
   with B1–B8, B11–B43, the cited lines, the ECMAScript specification
   and the LLPs of B41. B45 with B1–B8, B11–B44, the cited lines, the
   ECMAScript specification, LLP 0112 and the LLPs of B41. B46 with
   B1–B8, B11–B45, the cited lines, the ECMAScript specification,
   LLP 0112 and the LLPs of B41. B47 with B1–B8, B32, B35, the cited
   lines and LLPs 0156, 0159–0161. B48 with B1–B8, B32, B35, B46, B47,
   the cited lines, the ECMAScript specification and LLPs 0133, 0156
   and 0159–0161. B49 with B1–B8, B30, B32, B35 and B47 and LLPs
   0133, 0156 and 0159–0161.
2. **Checks.** Run `pnpm check llp-refs` and `pnpm check pairing` on
   the exact committed tree. This LLP has no dedicated executable
   check. For the shared model checks use
   [LLP 0111](0111-flight-quiescent-render.explainer.md#verification-and-completion)
   and the bounded profiles in Model above. For the runtime
   boundary of those profiles see the
   [paired replay record](../docs/support/flight-demand-render/README.md)
   and the respective rulings. Sampled fallback, wake and final
   commit observations corroborate the corresponding source paths.
   They do not count every actual React registration or establish
   the general `RJ`, `EX`, `RW`, `WS` or L1–L6 obligations. The paired
   replay record describes the historical React pin `f732f2ad70f3`.
   The archive `9637fccc` supplies the replay entry point for base
   composition, record yields, long fields, text-yield returns and
   record-yield returns. LLP 0289 records the B12 callback evidence at
   `04437cff`. Those modes record 69, 36, 36, 108, 72 and 36 production
   replays, respectively. A separate rerun of those six modes at the
   refreshed workspace pin `bd1b10d8245d` passed the same 357 sampled
   replays with matching build, Flight and DOM stamps. This rerun
   leaves the full source transfer to the refreshed pin open.
3. **Historical evidence.** The R-088 source and live pair in LLP
   0111 B5 refer to the
   [Q54 archive](../docs/support/flight-wire-round-3.md#q54-replay).
   A recovered copy verified all 146 entries of the sealed manifest
   with digest
   `bf379d2c2cb2ba389b1e53cf243f522d7f3fe3d8bdc1d6e7a29fd480b3b1cb71`.
   From an isolated `de1068dc` checkout with the matching lockfile,
   historical `react.sha` and everystate 0.4.7, the
   [LLP 0111 replay](0111-flight-quiescent-render.explainer.md#verification-and-completion)
   accepted both production traces and rejected both edited traces.
   This rechecks saved observations from the live pair. The launcher
   compares the trace pin with the checkout's `react.sha`.
   The earlier iterator manifest of LLP 0111 was also recovered and
   all 46 entries verified. The earlier Q61 abstract manifest matching
   `dc4022560ea60bd19bacce76db6eaf2ae65bd0b0836ba198986d86bfc8463138`
   remains unlocated. The available `q61/SHA256SUMS` has a different
   digest. Current finite model reruns check the checkout's model and
   profiles, without recovering that historical run.
4. **Gate grading.** Unchanged.
