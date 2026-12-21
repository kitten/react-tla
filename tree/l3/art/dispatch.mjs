import {watchWindowErrors} from '../../../kit/window-errors.mjs';

export function pressPath(window, path) {
  const checkWindowErrors = watchWindowErrors(window);
  try {
    path.dispatchEvent(new window.MouseEvent('click', {bubbles: true}));
  } finally {
    checkWindowErrors();
  }
}
