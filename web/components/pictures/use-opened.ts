import { useEffect, useState, type MouseEvent } from "react";
import { stepOf, takeStep } from "./step";

/**
 * Whether the pages of a post lie open over everything, and at which of them. That is a step of its own on the way back
 * (step.ts). The way forward opens them again, and so does loading the page anew. On a page that was left, nothing stays open.
 */
export function useOpened(name: string) {
  const [opened, setOpened] = useState<number>();
  const [byKey, setByKey] = useState(false);

  useEffect(() => {
    const look = () => setOpened((now) => stepOf(name) ?? now);
    const first = requestAnimationFrame(look);
    addEventListener("popstate", look);
    return () => {
      cancelAnimationFrame(first);
      removeEventListener("popstate", look);
      setOpened(undefined);
    };
  }, [name]);

  const open = (index: number, { detail }: MouseEvent) => {
    takeStep(name, index);
    // A key makes a click, too, but one without a pointer.
    setByKey(!detail);
    setOpened(index);
  };

  return { opened, byKey, open, close: () => setOpened(undefined) };
}
