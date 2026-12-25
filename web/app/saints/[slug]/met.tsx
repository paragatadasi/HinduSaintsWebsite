"use client";

import { useEffect } from "react";
import { meet } from "@/lib/journey";

/** Remembers whom somebody has met, so the sun leads to others. */
export function Met({ slug }: { slug: string }) {
  useEffect(() => void meet(slug), [slug]);
  return null;
}
