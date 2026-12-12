const module = 'FlightObservationService.tla';
const alt = 'FlightObservationService.alt.cfg';
export default [
  { name: 'observation-service-list-kept', file: module,
    find: "wq' = Tail(wq)", replace: "/\\ calls[Head(wq)] < 2 /\\ wq' = wq", property: 'AtMostOnce' },
  { name: 'observation-service-wrong-outcome', file: module, config: alt,
    find: "wq' = rejL /\\ wv' = \"rej\"", replace: "wq' = rejL /\\ wv' = \"ful\"", property: 'OutcomeOnly' },
  { name: 'observation-service-absent-called', file: module,
    find: 'Now = "Ful" /\\ f ->', replace: 'Now = "Ful" ->', property: 'AbsentSilent' },
  { name: 'observation-service-recipe-wakes', file: module,
    find: "wq' = <<>> /\\ wv' = wv", replace: "wq' = rejL /\\ wv' = wv", property: 'RecipeNotOutcome' },
  { name: 'observation-service-reinitialized', file: module, config: alt,
    find: 'Now == IF st = "Recipe"', replace: 'Now == IF st \\in {"Recipe", "Rej"}', property: 'Stable' },
  { name: 'observation-service-reentrant-lost', file: module,
    find: 'Now = "Ful" /\\ f ->', replace: 'Now = "Ful" /\\ f /\\ wq = <<>> ->', property: 'ExactlyOnce' },
  { name: 'observation-service-inline-native-continuation', file: module,
    find: `jobs' = IF np[r] = "none" THEN Append(q, <<"J2", r>>) ELSE q
            /\\ UNCHANGED <<note, seen>>`,
    replace: `jobs' = q
            /\\ note' = [note EXCEPT ![r] = IF np[r] = "none" THEN @ + 1 ELSE @]
            /\\ seen' = [seen EXCEPT ![r] = IF np[r] = "none" THEN v ELSE @]`,
    property: 'NativeContinuation' },
];
