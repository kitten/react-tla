const plugin = 'PluginEntry.tla', helpers = 'CompilerHelpers.tla';
export default [
  ['RuntimeEntry.tla','expose-runtime-on-server','PackageCondition',"root' = ~server","root' = TRUE"],
  [plugin,'suppress-hook-report','EntryPolicy','IF error THEN "CompileError"','IF error THEN "none"'],
  [plugin,'call-hook-on-false','EntryPolicy','THEN <<1,1,0>> ELSE','THEN <<1,1,1>> ELSE'],
  [plugin,'accept-bad-ast','NativeBridge','IF rust THEN "parse-error"','IF rust THEN "ok"'],
  [plugin,'drop-compat-import','EmittedCache','THEN "compat" ELSE','THEN "native" ELSE'],
  [helpers,'retain-on-reset','CacheReuse','step = 2 \\/ step = 3','step = 3'],
  [helpers,'leak-expected-hook','GuardStack','"2","allowed","blocked"','"2","allowed","allowed"'],
  [helpers,'reregister-counter','RegistryLifetime','1,0,0,1,0,2','1,0,1,1,0,2'],
  [helpers,'lose-nested-write','MutationLog','Write("m")','Write("n")'],
].map(([file, name, property, find, replace]) => ({file, name, property, find, replace}));
