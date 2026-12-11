const file = 'FlightOutcomeBlobOwed.tla';
const config = 'FlightOutcomeBlobOwed.alt.cfg';

export default [
  { name: 'outcome-blob-close-with-read-debt', file,
    find: '/\\ NoTasks /\\ closed\'',
    replace: '/\\ Seen(Close, Len(word)) /\\ closed\'', property: 'WireSafety' },
  { name: 'outcome-blob-publish-blocked-recipe', file,
    find: 'owner = "undef" \\/ owner \\in models', replace: 'owner # "none"',
    property: 'OutcomeSafety' },
  { name: 'outcome-blob-wake-wrong-owner', file, config,
    find: 'cells[i].owner = r[1]', replace: 'cells[i].owner # r[1]',
    property: 'OutcomeSafety' },
  { name: 'outcome-blob-terminal-drops-return', file,
    find: 'IF i = 1 THEN Old(1) ELSE Fill(i, Old(i))',
    replace: 'IF i = 1 THEN Old(1) ELSE IF i = 2 THEN Cell("init", "undef", FALSE) ELSE Fill(i, Old(i))',
    property: 'OutcomeSafety' },
  { name: 'outcome-blob-surplus-reuses-return', file, config,
    find: '<<TRUE, "undef">> ELSE', replace: '<<TRUE, "U">> ELSE',
    property: 'SurplusSafety' },
  { name: 'outcome-blob-drop-close-loop', file, config,
    find: 'IF i = 1 THEN Old(1) ELSE Fill(i, Old(i))',
    replace: 'IF i = 2 THEN Fill(i, Old(i)) ELSE Old(i)',
    property: 'OwedCompletion' },
  { name: 'outcome-blob-unserved-last-attachment', file,
    find: '\\E k \\in 1..Calls : Attach(k)',
    replace: '\\E k \\in 1..(Calls - 1) : Attach(k)',
    property: 'OwedCompletion' },
  ...['terminal-ahead', 'return-blocked', 'surplus-ahead', 'mixed', 'late-attach'].map((witness, i) => ({
    name: 'outcome-blob-cover-' + witness, file, ...(i % 2 ? { config } : {}),
    find: 'Witness == "off"', replace: 'Witness == "' + witness + '"', property: 'ExcludeWitness',
  })),
];
