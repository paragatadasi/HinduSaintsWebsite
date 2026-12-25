/**
 * Whatever somebody has chosen on a page stands in its address (/map#puri), without a further step on the way back. Next
 * overhears it only if the entry's own state is missing. It would then give up a page somebody has just asked for.
 */
export const keepInAddress = (choice: string) => history.replaceState(history.state, "", `#${choice}`);
