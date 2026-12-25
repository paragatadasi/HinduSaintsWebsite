/**
 * Design decisions the team has not made yet. Each one has the default of the testing edition, and is changed here and
 * nowhere else. A decision that has been made moves out of this file into the component it belongs to.
 */
import type { Ground } from "@/lib/library/schema";

export const choices = {
  /** Header and footer: ivory ("paper"), or dark green ("forest"). */
  frame: "paper" as "paper" | Extract<Ground, "forest">
};
