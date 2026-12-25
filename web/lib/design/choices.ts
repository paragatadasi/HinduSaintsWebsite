/**
 * Decisions the team has not made yet. Each one is changed here and nowhere else. The design has the default of the testing
 * edition. A decision that has been made moves out of this file into the component it belongs to.
 */
import type { Ground } from "@/lib/library/schema";

export const choices = {
  /** Header and footer: ivory ("paper"), or dark green ("forest"). */
  frame: "paper" as "paper" | Extract<Ground, "forest">,
  /**
   * My Journey: saving pages and words, and remembering whom somebody met. Not part of the first launch, because Legal has
   * to agree to it. While it is off, nothing is stored in the browser, nothing offers to save, and /journey does not exist.
   */
  journey: false as boolean
};
