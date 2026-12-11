const file = 'FlightPlainText.tla';

export default [
  ['refer-before-definition', 'FIFO', 'EndOf(prev) < EndOf(row) => prev \\in sent',
    'EndOf(prev) < EndOf(row) /\\ prev # "def" => prev \\in sent'],
  ['receive-partial-definition', 'FIFO', '/\\ EndOf(row) <= n}', '/\\ EndOf(row) - (IF row = "def" THEN 1 ELSE 0) <= n}'],
  ['close-without-owner', 'FIFO', '~closed /\\ sent = Rows', '~closed /\\ sent # {}'],
  ['definition-grants-text', 'Owned', '/\\ role \\in retained',
    '/\\ (role \\in retained \\/ (role = "text" /\\ "def" \\in retained))'],
  ['drop-text-service', 'Completes', '/\\ role \\in demanded \\ observed',
    '/\\ role # "text" /\\ role \\in demanded \\ observed'],
  ['unfair-service', 'Completes', ' /\\ WF_vars(Next)', ''],
].map(([label, property, find, replace]) => ({
  name: 'plain-text-' + label, file, property, find, replace,
}));
