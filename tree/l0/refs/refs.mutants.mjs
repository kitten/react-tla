export default [
  {
    name: 'mount an object ref without the instance',
    file: 'refs.ts',
    find: `  if (next === "object") {
    held = "instance";
    cleanup = false;
  } else if (next === "imperative") {`,
    replace: `  if (next === "object") {
    held = "clear";
    cleanup = false;
  } else if (next === "imperative") {`,
    property: 'attachesWhileMounted',
  },
  {
    name: 'leave the ref kind in place after unmount',
    file: 'refs.ts',
    find: '  kind = "none";\n  attached = false;',
    replace: '  kind = "object";\n  attached = false;',
    property: 'unmountDetaches',
  },
  {
    name: 'keep a callback cleanup on the new object ref',
    file: 'refs.ts',
    find: `  } else if (next === "object") {
    held = "instance";
    cleanup = false;
  } else {`,
    replace: `  } else if (next === "object") {
    held = "instance";
    cleanup = true;
  } else {`,
    property: 'updateReplacesRef',
  },
  {
    name: 'reattach a callback without running its cleanup',
    file: 'refs.ts',
    find: `  if (next === "callback" && registered >= Limit) return;
  ran = cleanup ? ran + 1 : ran;`,
    replace: `  if (next === "callback" && registered >= Limit) return;
  ran = ran;`,
    property: 'cleanupBeforeAttach',
  },
  {
    name: 'store a handle after the instance is gone',
    file: 'refs.ts',
    find: `  held = "clear";
  kind = "none";
  attached = false;`,
    replace: `  held = "h2";
  kind = "none";
  attached = false;`,
    property: 'handleOnlyWhileAttached',
  },
  {
    name: 'keep the instance in the ref after unmount',
    file: 'refs.ts',
    find: `  held = "clear";
  kind = "none";
  attached = false;`,
    replace: `  held = "instance";
  kind = "none";
  attached = false;`,
    property: 'detachedIsNotCurrent',
  },
  {
    name: 'skip the cleanup when the instance detaches',
    file: 'refs.ts',
    find: `  if (!attached) return;
  ran = cleanup ? ran + 1 : ran;`,
    replace: `  if (!attached) return;
  ran = ran;`,
    property: 'paired',
  },
];
