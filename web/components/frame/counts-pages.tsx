"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { countPage } from "@/lib/counting";

/** Counts that a page was opened, and nothing about who opened it. */
export function CountsPages() {
  const path = usePathname();
  useEffect(() => {
    countPage(path);
  }, [path]);
  return null;
}
