/**
 * What covers the whole page is a step of its own on the way back. So the gesture that everybody knows puts it away, and the
 * page below stays where it is. `name` says what was opened, and `at` where. Next's own notes on the page go along, so it
 * neither loads nor moves anything.
 */
export const takeStep = (name: string, at: number) => history.pushState({ ...history.state, over: { name, at } }, "");

/** Where it was opened, as long as the browser stands on that step. */
export const stepOf = (name: string): number | undefined => (history.state?.over?.name === name ? history.state.over.at : undefined);

/** Whoever puts it away with a button has gone back that step, too. */
export const stepBack = (name: string) => void (stepOf(name) !== undefined && history.back());
