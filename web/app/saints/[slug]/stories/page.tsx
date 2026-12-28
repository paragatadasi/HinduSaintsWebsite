import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Part } from "@/components/frame/part";
import { Post } from "@/components/pictures/post";
import { headOf, Told } from "@/components/shelves/told";
import { getSaint } from "@/lib/library";
import styles from "./stories.module.css";

export const metadata: Metadata = { title: "Stories" };

/** The third part of a profile: the collections and stories this saint is in, and what the archive has posted. */
export default async function StoriesPage({ params }: PageProps<"/saints/[slug]/stories">) {
  const saint = await getSaint((await params).slug);
  if (!saint) notFound();
  const { told, posts } = saint;
  if (!told.first.length && !posts.length) notFound();
  return (
    <>
      {told.first.length > 0 && <Part title={headOf(told)}><Told of={told} /></Part>}
      {posts.length > 0 && <Part title="From *Instagram*"><ul className={styles.posts}>{posts.map((post) => <li key={post.id}><Post post={post} /></li>)}</ul></Part>}
    </>
  );
}
