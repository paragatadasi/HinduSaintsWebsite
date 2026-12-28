import { useCallback, useLayoutEffect, useRef, useState } from "react";

/** Something that runs on beyond the edge: whether it is at its beginning or its end, and a way on for whoever has no finger on it. */
export function useRail<Rail extends HTMLElement>() {
  const rail = useRef<Rail>(null);
  const [ends, setEnds] = useState({ start: true, end: false });

  useLayoutEffect(() => {
    const element = rail.current;
    if (!element) return;
    const look = () => setEnds({ start: element.scrollLeft < 2, end: element.scrollLeft + element.clientWidth > element.scrollWidth - 2 });
    const size = new ResizeObserver(look);
    size.observe(element);
    element.addEventListener("scroll", look, { passive: true });
    return () => {
      size.disconnect();
      element.removeEventListener("scroll", look);
    };
  }, []);

  const move = useCallback((by: number) => rail.current?.scrollBy({ left: by * rail.current.clientWidth * 0.8 }), []);
  return { rail, ends, move, fits: ends.start && ends.end };
}
