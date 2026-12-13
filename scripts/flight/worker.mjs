import { pathToFileURL } from 'node:url';

export function requireFlightRunner(url) {
  if (process.argv[1] && url === pathToFileURL(process.argv[1]).href
      && process.env.REACT_TLA_FLIGHT_DISPATCH !== '1') {
    throw new Error('Use pnpm flight --list to select a Flight case');
  }
}
