import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Band } from "@/components/frame/band";
import { Post } from "@/components/pictures/post";
import { Poster } from "@/components/pictures/poster";
import { SectionHead } from "@/components/type/section-head";
import { vars } from "@/lib/design/vars";
import { getSaint } from "@/lib/library";
import { hasPart } from "../parts";
import styles from "./stories.module.css";

export const metadata: Metadata = { title: "Stories" };

/** The fourth part of a profile: stories and collections this saint is in, and what the archive has posted. */
export default async function StoriesPage({ params }: PageProps<"/saints/[slug]/stories">) {
  const saint = await getSaint((await params).slug);
  if (!hasPart(saint, "stories")) notFound();
  const { stories, posts } = saint;
  return (
    <>
      {stories.length > 0 && (
        <Band>
          <div className={styles.group}>
            <SectionHead title={stories.some(({ kind }) => kind === "Collection") ? "Stories & *collections*" : "Stories"} />
            <ul className={styles.stories} style={vars({ "--count": stories.length })}>
              {stories.map((reading) => (
                <li key={reading.href} className={styles.story}>
                  <Poster reading={reading} />
                  {reading.opening && <p className="type-body">{reading.opening}</p>}
                </li>
              ))}
            </ul>
          </div>
        </Band>
      )}
      {posts.length > 0 && (
        <Band>
          <div className={styles.group}>
            <SectionHead title="On *Instagram*" />
            <ul className={styles.posts}>{posts.map((post) => <li key={post.id}><Post post={post} /></li>)}</ul>
          </div>
        </Band>
      )}
    </>
  );
}
