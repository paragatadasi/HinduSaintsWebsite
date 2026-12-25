"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Choices } from "@/components/actions/choices";
import { FindableWall } from "@/components/shelves/findable-wall";
import { keepInAddress } from "@/lib/address";
import type { Findable } from "@/lib/library/search";

/** Each has an address, so a film can lead to all films, and somebody who comes back finds what they had chosen. */
const VIEWS = [
  { label: "All", value: "all-stories" },
  { label: "Read", value: "read" },
  { label: "Watch", value: "watch" }
] as const;

type View = (typeof VIEWS)[number]["value"];

/** Every story and film, newest first. The posters are made on the server. */
export function StoryWall({ stories }: { stories: Array<Findable & { key: string; film: boolean; card: ReactNode }> }) {
  const [view, setView] = useState<View>("all-stories");

  useEffect(() => {
    const look = () => {
      const asked = VIEWS.find(({ value }) => value === location.hash.slice(1));
      if (asked) setView(asked.value);
    };
    look();
    addEventListener("hashchange", look);
    return () => removeEventListener("hashchange", look);
  }, []);

  const choose = (next: View) => {
    setView(next);
    keepInAddress(next);
  };

  return (
    // All three addresses lead to the same wall.
    <div id="read">
      <div id="watch">
        <FindableWall
          id="all-stories"
          title="All *stories*"
          label="Search stories"
          items={stories.filter(({ film }) => view === "all-stories" || film === (view === "watch"))}
          wall="wall-posters"
          tool={stories.some(({ film }) => film) && <Choices label="Stories to show" options={VIEWS} chosen={view} onChoose={choose} />}
          none="No story by that name."
        />
      </div>
    </div>
  );
}
