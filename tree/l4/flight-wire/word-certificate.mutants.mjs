const file = 'FlightWordCertificate.tla';
const alt = 'FlightWordCertificate.alt.cfg';
export default [
  { name: 'word-certificate-alias-reserves', file, config: alt,
    find: 'IF Fault = "resymbol" THEN', replace: 'IF TRUE THEN', property: 'ReservationConserved' },
  { name: 'word-certificate-ids-collide', file, config: alt,
    find: 'IF Fault = "collide" THEN next', replace: 'IF TRUE THEN next', property: 'FramingAdmitted' },
  { name: 'word-certificate-empty-without-reader', file, config: alt,
    find: 'CASE Fault = "defafter"', replace: 'CASE TRUE', property: 'EmptySuccessor' },
  { name: 'word-certificate-text-after-reader', file, config: alt,
    find: '[] Fault = "latetext"', replace: '[] TRUE', property: 'InstallBeforeRead' },
  { name: 'word-certificate-grant-on-placeholder', file, config: alt,
    find: 'Deps(w) \\/ Fault = "early"', replace: 'Deps(w) \\/ TRUE', property: 'GrantSound' },
  { name: 'word-certificate-eof-grants', file, config: alt,
    find: 'IF Fault = "eofgrant" THEN rcvd', replace: 'IF TRUE THEN rcvd', property: 'NoEofGrant' },
  { name: 'word-certificate-early-terminal', file, config: alt,
    find: 'itemsQ = NI \\/ Fault = "termearly"', replace: 'TRUE', property: 'TerminalOwned' },
  { name: 'word-certificate-copies-alias', file,
    find: 'Fault # "copy"', replace: 'FALSE', property: 'CompletedAgrees' },
  { name: 'word-certificate-no-late-writer', file, config: alt,
    find: 'Fault = "nolate"', replace: 'TRUE', property: 'EventuallyCompletes' },
];
