import { captionOf, firstLines } from "@/lib/captions";
import type { Post as PostRecord } from "@/lib/library/records";
import { PostCard } from "./post-card";

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** A post of the archive. Its words are made ready here, so a browser gets nothing but what it shows. */
export function Post({ post: { href, postedAt, caption, slides } }: { post: PostRecord }) {
  const { told, notes } = captionOf(caption), first = firstLines(told);
  return <PostCard href={href} posted={{ at: postedAt, day: DAY.format(new Date(postedAt)) }} slides={slides} first={first} told={first.join() === told.join() ? undefined : told} notes={notes} />;
}
