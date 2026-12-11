const file = 'FlightInlineTokens.tla';

export default [
  ['publish-prefix', 'FIFO', 'Boundary(i) <= n}', 'Boundary(i) - 1 <= n}'],
  ['close-before-result', 'FIFO', '~closed /\\ published = Count', '~closed /\\ published > 0'],
  ['grant-without-receipt', 'Ready', 'i \\in (demanded \\cap retained) \\ observed', 'i \\in demanded \\ observed'],
  ['lose-result-service', 'Completes', '/\\ i \\in (demanded', '/\\ i # 2 /\\ i \\in (demanded'],
  ['unfair-service', 'Completes', ' /\\ WF_vars(Next)', ''],
].map(([label, property, find, replace]) => ({
  name: 'inline-tokens-' + label, file, property, find, replace,
}));
