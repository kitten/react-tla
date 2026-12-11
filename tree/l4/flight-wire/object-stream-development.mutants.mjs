const file = 'FlightObjectStreamDevelopment.tla';

export default [
  ['drop-blob-debug-attachment', 'Boundary',
    "blobDebug' = (blobDebug \\/ row = \"D\")", "blobDebug' = blobDebug"],
  ['skip-close-count-release', 'Boundary',
    'row \\in {"root", "C", "blob"}', 'row \\in {"root", "blob"}'],
  ['reverse-wake-registration', 'Ordered',
    'jobs \\o waiting \\o (IF io THEN <<0>> ELSE <<>>)',
    'jobs \\o [i \\in 1..Len(waiting) |-> waiting[Len(waiting)+1-i]] \\o (IF io THEN <<0>> ELSE <<>>)'],
  ['drop-terminal-read-service', 'Completes',
    '/\\ pending /\\ Len(reads) < Len(effects)',
    '/\\ pending /\\ Len(reads) < Len(effects) /\\ Len(reads) < Len(Ordinals)-1'],
].map(([label, property, find, replace]) => ({
  name: 'object-stream-development-' + label, file, property, find, replace,
}));
