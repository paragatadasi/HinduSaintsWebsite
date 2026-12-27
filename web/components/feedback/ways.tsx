"use client";

import { usePathname } from "next/navigation";
import { Action } from "@/components/actions/action";
import { Tool } from "@/components/actions/tool";
import type { Line } from "@/lib/library/records";
import { asked } from "./state";

/** Among the tools of a page: a note about it. */
export const FeedbackTool = ({ about, bare }: { about: Line; bare?: boolean }) =>
  <Tool icon="speech" name="Share your feedback" word="Feedback" bare={bare} aria-haspopup="dialog" onClick={() => asked.set({ about })} />;

/** In the footer: the same form about nothing in particular, beside the page somebody is on. In a new tab it is a page of its own. */
export function ContactUs() {
  const path = usePathname();
  return (
    <Action
      href="/contact"
      onNavigate={(event) => {
        if (path === "/contact") return;
        event.preventDefault();
        asked.set({});
      }}
    >
      Contact us
    </Action>
  );
}
