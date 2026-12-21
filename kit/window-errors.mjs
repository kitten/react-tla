// jsdom reports listener exceptions on Window instead of throwing from
// dispatchEvent. Keep recording through scheduled replay and teardown.
export function watchWindowErrors(window) {
  const failures = [];
  function capture(event) {
    failures.push(event.error ?? new Error(event.message));
    event.preventDefault();
  }
  window.addEventListener('error', capture);
  return function checkWindowErrors() {
    window.removeEventListener('error', capture);
    if (failures.length) throw failures[0];
  };
}
