"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";
import { Action } from "@/components/actions/action";
import styles from "./back-to-life.module.css";

/** The end of every part but the first, so nobody has to go up to the ribbon again. */
export function BackToLife({ href, children }: { href: string; children: ReactNode }) {
  if (!useSelectedLayoutSegment()) return null;
  return <p className={styles.back}><Action href={href} arrow="left" tone="accent">{children}</Action></p>;
}
