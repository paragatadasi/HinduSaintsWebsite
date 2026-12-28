import type { RibbonPart } from "@/components/frame/ribbon";
import type { Profile } from "@/lib/library";

/** The parts of a profile that have something in them. Every saint has a life, even when nobody has told it yet. */
export function partsOf({ connections, told, posts, doors }: Profile): RibbonPart[] {
  return [
    { segment: null, label: "Life", icon: "life" },
    ...(connections.length ? [{ segment: "connections", label: "Connections", icon: "connections" } as const] : []),
    ...(told.first.length || posts.length ? [{ segment: "stories", label: "Stories", icon: "stories" } as const] : []),
    ...(doors ? [{ segment: "experiences", label: "Experiences", icon: "experiences" } as const] : [])
  ];
}
