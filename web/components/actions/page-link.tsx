"use client";

import type { Route } from "next";
import Link from "next/link";
import { useState, type ComponentProps } from "react";

type Props = Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & { href: string };

/**
 * A link to a page of this site. The page is fetched when somebody reaches for the link, so it is there when they
 * touch it, and a cover can grow into it (components/pictures/morph.tsx). Everything that opens a record uses it.
 */
export function PageLink({ href, ...props }: Props) {
  const [reached, setReached] = useState(false);
  const reach = () => setReached(true);
  return <Link {...props} href={href as Route} prefetch={reached || "auto"} onPointerEnter={reach} onFocus={reach} />;
}
