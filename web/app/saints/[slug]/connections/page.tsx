import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Lives } from "@/components/sky/lives";
import { getSaint } from "@/lib/library";

export const metadata: Metadata = { title: "Connections" };

/** The web around one saint. A saint without any connection has no such page, and no way to it in the ribbon. */
export default async function ConnectionsPage({ params }: PageProps<"/saints/[slug]/connections">) {
  const { slug } = await params;
  const saint = await getSaint(slug);
  if (!saint?.connections.length) notFound();
  return <Lives title="Lives *intertwined*" world="stars" start={slug} profile />;
}
