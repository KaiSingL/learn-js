// Singular modal ownership: at most one dialog owns the keyboard at a
// time. Dialogs claim a name while open; global shortcuts (lesson
// arrows, Ctrl+K, slash) check here before acting, so a keystroke meant
// for the open dialog cannot also drive the page underneath it.
const owners = new Set();

export function claimModal(name) {
  owners.add(name);
  return function releaseModal() {
    owners.delete(name);
  };
}

export function isModalOpen(except) {
  for (const owner of owners) {
    if (owner !== except) return true;
  }
  return false;
}

// Focus containment for modal dialogs. Invisible backdrop close buttons
// carry tabIndex -1, so they never appear here; only visible, enabled,
// tabbable controls inside the dialog take part in the cycle.
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), ' +
  'select:not([disabled]), textarea:not([disabled]), ' +
  '[tabindex]:not([tabindex="-1"])';

export function focusableIn(container) {
  if (!container || !container.querySelectorAll) return [];
  const found = container.querySelectorAll(FOCUSABLE_SELECTOR);
  const focusable = [];
  for (let i = 0; i < found.length; i += 1) {
    const element = found[i];
    if (element.disabled) continue;
    if (typeof element.tabIndex === "number" && element.tabIndex < 0) continue;
    // Skip anything not rendered (display: none ancestors report no rects).
    if (element.getClientRects && element.getClientRects().length === 0) continue;
    focusable.push(element);
  }
  return focusable;
}

// Handle a Tab keydown for an open dialog: wrap at both ends, and pull
// focus back inside when it has escaped (for example after clicking a
// non-focusable area of the dialog, which drops focus on the body).
// Returns true when the key was consumed.
export function trapTabKey(event, container, activeElement) {
  if (!event || event.key !== "Tab") return false;
  const focusable = focusableIn(container);
  if (focusable.length === 0) {
    event.preventDefault();
    return true;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const index = focusable.indexOf(activeElement);
  if (index === -1) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return true;
  }
  if (event.shiftKey && index === 0) {
    event.preventDefault();
    last.focus();
    return true;
  }
  if (!event.shiftKey && index === focusable.length - 1) {
    event.preventDefault();
    first.focus();
    return true;
  }
  return false;
}
