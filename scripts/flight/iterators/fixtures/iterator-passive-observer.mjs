import assert from 'node:assert/strict';

// LLP 0126 B13 uses two registrations of the same function, a marker,
// one synchronous nested registration, and a native Promise subscription.
export function passiveObserver(cell, record, reject) {
  let seen = 0;
  function same(...args) {
    const id = ++seen;
    record(id, this, args);
    if (id === 1) {
      assert.equal(cell.then(function (...nested) { record(3, this, nested); }, reject), undefined);
      record(0, this, args);
    }
    return 'ignored';
  }

  return {
    attach(action) {
      const callback = action === 'Marker' ? function (...args) { record(6, this, args); } : same;
      assert.equal(cell.then(callback, reject), undefined);
    },
    subscribe() {
      return Promise.resolve(cell).then(function (...args) {
        record(5, this, args);
      }, reject);
    },
    get seen() { return seen; },
  };
}
