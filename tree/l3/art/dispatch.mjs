// jsdom reports listener exceptions on Window without throwing from dispatchEvent.
export function pressPath(window, path) {
  const failures = [];
  function capture(event) {
    failures.push(event.error ?? new Error(event.message));
    event.preventDefault();
  }
  window.addEventListener('error', capture);
  try {
    path.dispatchEvent(new window.MouseEvent('click', {bubbles: true}));
  } finally {
    window.removeEventListener('error', capture);
  }
  if (failures.length) throw failures[0];
}
