const file = 'FlightLatePipeWitness.tla';
export default [
  { name: 'late-pipe-witness-bypass', file,
    find: 'ELSE LStep(ScriptL[pc - LenP + 1]) /\\ UNCHANGED pVars',
    replace: 'ELSE LStep(ScriptL[pc - LenP + 1]) /\\ pProd\' = 0 /\\ UNCHANGED <<pReg, pErr, pWire, pOwed, pRx, ' +
      'pInst, pRootSeen, pItemsIn, pBuf, pWi, pClosed, pWAtE, pF, pCur, pCalls, pBind>>', property: 'Refines' },
  { name: 'late-pipe-witness-closed-guard', file,
    find: 'cur <- lCur, calls <- lCalls, bind <- lBind',
    replace: 'cur <- lCur, calls <- lCalls, bind <- lBind, Fault <- "closedguard"', property: 'BaseRules' },
  { name: 'late-pipe-witness-no-owed-item', file,
    find: 'Cut(<<X, Root, Y1, E>>), Cut(<<Y2>>)', replace: 'Cut(<<X, Root, Y1, Y2, E>>)', property: 'Outcomes' },
];
