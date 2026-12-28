"use client";

import { useEffect } from "react";
import { whenStill } from "@/components/movement/still";
import { savesData } from "@/lib/design/saves-data";
import type { Files } from "./picture";

/**
 * Fetches pictures of a page that somebody will probably walk into from here (components/landscape/way-in.ts), so that they are
 * there in its first moment. This page comes first: it waits until that is loaded and rests. Where every megabyte counts, it
 * fetches nothing.
 */
export function Ahead({ files }: { files: Files[] }) {
  useEffect(() => {
    const off = new AbortController();
    void (async () => {
      if (document.readyState !== "complete") await new Promise((done) => addEventListener("load", done, { once: true, signal: off.signal }));
      await whenStill(off.signal);
      if (off.signal.aborted || savesData()) return;
      for (const { src, srcSet = "", sizes = "", media } of files) if (!media || matchMedia(media).matches) Object.assign(new Image(), { fetchPriority: "low", sizes, srcset: srcSet, src });
    })();
    return () => off.abort();
  }, [files]);
  return null;
}
