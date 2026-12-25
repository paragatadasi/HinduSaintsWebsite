import type { Metadata } from "next";
import { Action } from "@/components/actions/action";
import { Empty } from "@/components/states/empty";

export const metadata: Metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <Empty title="This path *ends here*" level={1}>
      <p>The page you are looking for has moved, or was never here.</p>
      <Action href="/saints" arrow="right" tone="accent">Meet the saints</Action>
      <Action href="/search">Search</Action>
    </Empty>
  );
}
