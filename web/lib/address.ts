/**
 * Whatever somebody has chosen on a page stands in its address (/map#puri), without a further step on the way back. Without a
 * choice it is the address of the page alone. Next overhears it only if the entry's own state is missing. It would then give up
 * a page somebody has just asked for.
 */
export const keepInAddress = (choice?: string) => history.replaceState(history.state, "", choice ? `#${choice}` : location.pathname + location.search);
