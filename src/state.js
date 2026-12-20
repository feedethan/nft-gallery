/**
 * Gallery state machine: pointer-lock phase + which NFT is being examined.
 * LOCK/UNLOCK drive the entry overlay; EXAMINE drives the detail panel.
 */
export function galleryReducer(state, action) {
  switch (action.type) {
    case "LOCK":
      return { locked: true, examiningId: state.examiningId };
    case "UNLOCK":
      return { locked: false, examiningId: null };
    case "EXAMINE":
      return { ...state, examiningId: action.id };
    default:
      return state;
  }
}
