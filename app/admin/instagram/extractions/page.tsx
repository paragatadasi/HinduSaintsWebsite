import Link from "next/link";
import type { Route } from "next";
import { db } from "@/lib/db";
import { requireCapability, assertSaintsVisibleToUser } from "@/lib/admin-access";
import { hasCapability } from "@/lib/permissions";
import { ReviewSection, ReviewWorkflow } from "@/components/admin/review-ui";
import { CarouselImportForm } from "./import-form";

export default async function CarouselExtractionsPage({ searchParams }: {
  searchParams: Promise<{ q?: string; instagramItemId?: string; saintId?: string }>;
}) {
  const actor = await requireCapability("view_instagram_review");
  const { q = "", instagramItemId, saintId } = await searchParams;
  const query = q.trim().slice(0, 200);
  const saintScope = hasCapability(actor.roles, "view_full_saint_catalog") ? {} : { teamVisibility: "public" as const };
  const links = query ? await db.instagramItemSaint.findMany({
    where: { matchStatus: { in: ["matched", "published"] },
      saint: { ...saintScope, OR: [
        { displayName: { contains: query, mode: "insensitive" } },
        { canonicalName: { contains: query, mode: "insensitive" } },
        { aliases: { some: { alias: { contains: query, mode: "insensitive" } } } }
      ] },
      instagramItem: { type: "carousel", status: { not: "ignored" }, OR: [{ contentType: "biography" }, { contentType: null }] } },
    include: { saint: { select: { displayName: true } }, instagramItem: { select: { instagramUrl: true, postedAt: true } } },
    orderBy: { id: "asc" }, take: 51
  }) : [];
  const selected = instagramItemId && saintId ? await db.instagramItemSaint.findFirst({
    where: { instagramItemId, saintId, matchStatus: { in: ["matched", "published"] }, saint: saintScope,
      instagramItem: { type: "carousel", status: { not: "ignored" }, OR: [{ contentType: "biography" }, { contentType: null }] } },
    include: { saint: { select: { displayName: true } } }
  }) : null;
  if (selected) await assertSaintsVisibleToUser(actor, [selected.saintId]);
  return <div className="admin-stack">
    <h1>Carousel extractions</h1>
    <ReviewWorkflow eyebrow="Source selection" title="Find a matched carousel">
      <ReviewSection title="Saint">
        <form className="admin-filter-form" method="get">
          <label className="admin-field">Saint name<input name="q" type="search" defaultValue={query} required /></label>
          <button className="admin-form-button" type="submit">Search</button>
        </form>
        {query && !links.length ? <p>No matched biography carousels found. Try another spelling or an alias.</p> : null}
        <ul>{links.slice(0, 50).map(link => <li key={link.id}>
          <Link href={("/admin/instagram/extractions?" + new URLSearchParams({ q: query, instagramItemId: link.instagramItemId, saintId: link.saintId })) as Route}>
            {link.saint.displayName} — {link.instagramItem.postedAt?.toISOString().slice(0, 10) ?? "Post date unknown"} — {link.instagramItem.instagramUrl}
          </Link>
        </li>)}</ul>
        {links.length > 50 ? <p>Showing 50 matches. Refine the saint name to narrow the results.</p> : null}
      </ReviewSection>
    </ReviewWorkflow>
    {selected ? <><h2>{selected.saint.displayName}</h2><CarouselImportForm key={selected.id} instagramItemId={selected.instagramItemId} saintId={selected.saintId} canSubmit={hasCapability(actor.roles, "edit_long_form_content")} /></> : instagramItemId || saintId ? <p>The selected carousel match is unavailable. Search again.</p> : null}
  </div>;
}
