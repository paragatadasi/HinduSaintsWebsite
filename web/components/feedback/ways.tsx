"use client";

import { usePathname } from "next/navigation";
import { Action } from "@/components/actions/action";
import { Icon } from "@/components/icon";
import { plain } from "@/lib/design/titles";
import { asked, thisPage } from "./state";

/** In the header, beside the search: a note about the page that is open. */
export function FeedbackButton({ className }: { className: string }) {
  const about = thisPage.use();
  if (!about) return null;
  return (
    <button type="button" className={className} data-tip="Send feedback" aria-label={`Send feedback about ${plain(about.title)}`} aria-haspopup="dialog" onClick={() => asked.set({ about })}>
      <Icon name="speech" />
    </button>
  );
}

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
