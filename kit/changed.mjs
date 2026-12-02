export const leafParents = {
  lanes: ['update-queue'],
  scheduler: [],
  'root-schedule': ['scheduler'],
  'render-phase': ['lanes'],
  'commit-phase': ['render-phase'],
  effects: ['commit-phase'],
  refs: ['commit-phase'],
  context: ['render-phase'],
  'update-queue': [],
};

const leafDirectories = Object.fromEntries(Object.keys(leafParents).map((leaf) => [`tree/l0/${leaf}/`, leaf]));

export function selectLeaves(paths) {
  const found = new Set();
  for (const path of paths) {
    for (const [prefix, leaf] of Object.entries(leafDirectories)) {
      if (path.startsWith(prefix)) found.add(leaf);
    }
    if (path.startsWith('harness/') || ['kit/leaves.mjs', 'kit/word-guards.mjs', 'kit/capabilities.mjs'].includes(path)) {
      for (const leaf of Object.keys(leafParents)) found.add(leaf);
    }
  }
  for (const leaf of [...found]) {
    for (const parent of leafParents[leaf] ?? []) found.add(parent);
  }
  return [...found];
}
