import type { RibbonPart } from "@/components/frame/ribbon";
import type { Profile } from "@/lib/library";

/** The parts of a profile that have something in them. Every saint has a life, even when nobody has told it yet. */
export function partsOf({ connections, places, stories, posts, pilgrimages, invitation, words }: Profile): RibbonPart[] {
  return [
    { segment: null, label: "Life", icon: "life" },
    ...(connections.length ? [{ segment: "connections", label: "Connections", icon: "connections" } as const] : []),
    ...(places.length ? [{ segment: "places", label: "Places", icon: "places" } as const] : []),
    ...(stories.length || posts.length ? [{ segment: "stories", label: "Stories", icon: "stories" } as const] : []),
    ...(pilgrimages.length || invitation || words.length ? [{ segment: "experiences", label: "Experiences", icon: "experiences" } as const] : [])
  ];
}

/** Whether a page exists for this part of this saint. Without it, the address answers "not found". */
export const hasPart = (saint: Profile | undefined, segment: string): saint is Profile =>
  saint !== undefined && partsOf(saint).some((part) => part.segment === segment);
