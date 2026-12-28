import { useLayoutEffect, useRef, type RefObject } from "react";
import { arriveAt, type Departure } from "./departure";
import { openWay, type Way } from "./way-in";

/** React may set a page up twice, right after each other. */
const TWICE = 500;

/**
 * Lets a page grow out of the picture that somebody pressed to come here. `enter` says how (way-in.ts). It is called once, and
 * never for whoever comes back, asks for the address, follows any other link or asked for less movement. `unless` is asked in that
 * moment, too.
 */
export function useArrival(slug: string | undefined, page: RefObject<HTMLElement | null>, enter: (way: Way, page: HTMLElement) => void, unless?: () => boolean) {
  const from = useRef<{ departure?: Departure; at: number }>(undefined);
  useLayoutEffect(() => {
    if (!slug) return undefined;
    const again = from.current && performance.now() - from.current.at < TWICE ? from.current.departure : undefined, departure = arriveAt(slug) ?? again;
    from.current = { departure, at: performance.now() };
    if (!departure?.print || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches || unless?.()) return undefined;
    const way = openWay(departure);
    // Next brings a new page to its top after this. In the frame that follows, somebody arrives.
    const arrival = requestAnimationFrame(() => enter(way, page.current!));
    return () => {
      cancelAnimationFrame(arrival);
      way.end();
    };
  }, [enter, page, slug, unless]);
}
