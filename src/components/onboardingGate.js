/* Shared "the first-run introduction is on screen" flag.
 *
 * The announcement modal is mounted by the route wrapper, not by the
 * workspace, so it cannot receive a prop. This module gives both sides one
 * switch: the workspace sets it while the questions, welcome card or tour are
 * up, and the announcement modal subscribes and stays out of the way. */

let open = false;
const listeners = new Set();

export function isOnboardingOpen() {
  return open;
}

export function setOnboardingOpen(next) {
  const value = Boolean(next);
  if (value === open) return;
  open = value;
  listeners.forEach((listener) => {
    try { listener(value); } catch { /* a broken listener must not block the rest */ }
  });
}

export function subscribeOnboarding(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
