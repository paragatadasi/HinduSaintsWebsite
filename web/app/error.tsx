"use client";

import { useEffect } from "react";
import { Action } from "@/components/actions/action";
import { Empty } from "@/components/states/empty";
import { countError } from "@/lib/counting";

/** Something failed on this page. The rest of the site still works. */
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  // The browser hears nothing of what is caught here.
  useEffect(() => {
    countError(error);
  }, [error]);
  return (
    <Empty title="Something *went wrong*" level={1}>
      <p>This page could not be shown. It may help to try again.</p>
      <Action onClick={retry} tone="accent" line>Try again</Action>
      <Action href="/">Go to the beginning</Action>
    </Empty>
  );
}
