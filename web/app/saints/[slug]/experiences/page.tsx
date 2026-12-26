import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Part } from "@/components/frame/part";
import { Doors } from "@/components/shelves/doors";
import { getSaint } from "@/lib/library";

export const metadata: Metadata = { title: "Experiences" };

/** The last part of a profile: sit with this saint, or walk a pilgrimage they belong to. */
export default async function ExperiencesPage({ params }: PageProps<"/saints/[slug]/experiences">) {
  const saint = await getSaint((await params).slug);
  if (!saint?.doors) notFound();
  return <Part title="Experiences"><Doors of={saint.doors} /></Part>;
}
