const file = 'ARTSurface.tla';
export default [
  {file, name: 'leave-shape-first', property: 'SurfaceDrawing',
    find: 'position |-> IF moved THEN 1 ELSE 0', replace: 'position |-> 0'},
  {file, name: 'retain-old-gradient', property: 'FillResource',
    find: 'resources |-> IF moved THEN 0 ELSE 1', replace: 'resources |-> 1'},
  {file, name: 'retain-art-listener', property: 'ListenerSwap',
    find: 'Draw(TRUE, "none")', replace: 'Draw(TRUE, "object")'},
];
