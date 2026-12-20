/**
 * Pure examine-state transitions, extracted so the frame loop and the E key
 * share one definition and the behavior is unit-testable.
 *
 * - frameExamineUpdate: called every frame with the current raycast hit.
 *   Auto-closes the panel when the examined painting is no longer the one in
 *   range (looked away, or turned to a different painting).
 * - keyExamineUpdate: called on E. Toggles open/close, or switches to the
 *   painting currently in range.
 */
export function frameExamineUpdate({ hitId, examiningId }) {
  if (examiningId !== null && hitId !== examiningId) return null;
  return examiningId;
}

export function keyExamineUpdate({ hitId, examiningId }) {
  if (hitId === null) return examiningId;
  return examiningId === hitId ? null : hitId;
}
