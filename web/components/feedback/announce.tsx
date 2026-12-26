"use client";

import { useLayoutEffect } from "react";
import type { Line } from "@/lib/library/records";
import { thisPage } from "./state";

/** Tells the header which page is open. A page that was left stays in memory, but its effects end. */
export function Announce({ about }: { about: Line }) {
  useLayoutEffect(() => {
    thisPage.set(about);
    return () => {
      if (thisPage.get() === about) thisPage.set(undefined);
    };
  }, [about]);
  return null;
}
