const core = 'FlightItemLayout.tla';
const proof = 'FlightItemLayoutProof.tla';
// LLP 0179 B2-B3. Each mutant edits the live layout core or the width
// hypothesis once and names the theorem that must fail.
export default {
  module: proof,
  deps: [{ file: core, extends: 'EXTENDS Naturals' }],
  extends: 'EXTENDS FlightItemLayout, TLAPS',
  goal: 'THEOREM Layout == ASSUME LayoutConsts PROVE LayoutLaws',
  laws: [
    'LayoutLaws ==',
    '  /\\ EStart(1) = 3',
    '  /\\ \\A a \\in 1 .. N : EStart(a + 1) = EStart(a) + Width(a)',
    '  /\\ \\A a \\in 1 .. N : \\A k \\in EStart(a) .. ELast(a) : ItemOf(k) = a',
    '  /\\ \\A k \\in 3 .. EStart(N + 1) - 1 :',
    '       ItemOf(k) \\in 1 .. N /\\ EStart(ItemOf(k)) <= k /\\ k <= ELast(ItemOf(k))',
  ].join('\n'),
  premises: [
    { file: proof, text: 'LayoutConsts == N \\in Nat /\\ \\A a \\in 1 .. N : Width(a) \\in Nat /\\ Width(a) >= 1\n' },
    { file: core, text: [
      'Body(g, a) == IF a <= 1 THEN 3 ELSE g[a - 1] + Width(a - 1)',
      'EStartF[a \\in 1 .. N + 1] == Body(EStartF, a)',
      'EStart(a) == EStartF[a]',
      'ELast(a) == EStart(a + 1) - 1',
      'ItemOf(k) == CHOOSE a \\in 1 .. N : EStart(a) <= k /\\ k <= ELast(a)',
      '====',
    ].join('\n') },
  ],
  mutants: [
    { name: 'layout-start-shift', file: core,
      find: 'IF a <= 1 THEN 3 ELSE', replace: 'IF a <= 1 THEN 4 ELSE', theorem: 'EStartStep' },
    { name: 'layout-width-of-self', file: core,
      find: 'g[a - 1] + Width(a - 1)', replace: 'g[a - 1] + Width(a)', theorem: 'EStartStep' },
    { name: 'layout-domain-short', file: core,
      find: 'EStartF[a \\in 1 .. N + 1]', replace: 'EStartF[a \\in 1 .. N]', theorem: 'EStartFix' },
    { name: 'layout-last-overlap', file: core,
      find: 'ELast(a) == EStart(a + 1) - 1', replace: 'ELast(a) == EStart(a + 1)', theorem: 'Before' },
    { name: 'layout-item-past-n', file: core,
      find: 'CHOOSE a \\in 1 .. N :', replace: 'CHOOSE a \\in 1 .. N + 1 :', theorem: 'ItemOfBlock' },
    { name: 'layout-empty-width', file: proof,
      find: 'Width(a) \\in Nat /\\ Width(a) >= 1', replace: 'Width(a) \\in Nat', theorem: 'MonoStep' },
  ],
};
