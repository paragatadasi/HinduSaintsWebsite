"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";
import { ROOMS } from "./sections";

/** What stands around every page. It steps back where somebody has come to sit, and the room has its own way out. */
export function OutsideRooms({ children }: { children: ReactNode }) {
  return ROOMS.includes(useSelectedLayoutSegment() ?? "") ? null : children;
}
