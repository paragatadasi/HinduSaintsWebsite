import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { projectKioskContent } from "@/lib/kiosk-projection";
import { PUBLIC_CACHE_TAGS, PUBLIC_DATA_CACHE_SECONDS } from "@/lib/public-cache";
import { getPublicInstagramMediaAssetUrls, getRecentInstagramCarouselPreviews } from "@/lib/public-instagram";
import { getPublicMapPageData } from "@/lib/public-places";
import { PUBLIC_TRADITION_STATUSES } from "@/lib/public-tradition-visibility";
import { formatRelationshipType, getReciprocalRelationshipType } from "@/lib/saint-relationships";
import { getSiteUrl } from "@/lib/seo";

const REVIEWED_MATCHES = ["matched", "published"] as const;

/**
 * Everything the entrance screen shows, from the same published records as the public pages.
 * Every query names its fields, so museum and relic data cannot slip in when a model grows.
 */
export const getKioskContent = unstable_cache(async () => {
  const [saints, traditions, relationships, map, posts, recentPosts] = await Promise.all([
    getSaintRows(),
    db.tradition.findMany({
      where: { status: { in: [...PUBLIC_TRADITION_STATUSES] } },
      select: { slug: true, name: true, status: true, shortDescription: true }
    }),
    db.saintRelationship.findMany({
      where: { publicVisible: true, status: "published" },
      select: { fromSaintId: true, toSaintId: true, relationshipType: true },
      orderBy: { id: "asc" }
    }),
    getPublicMapPageData(),
    getPostRows(),
    getRecentInstagramCarouselPreviews()
  ]);

  return projectKioskContent({
    saints,
    traditions,
    relationships,
    places: map.mapData.points,
    stories: [
      ...posts.map((post) => ({
        url: post.instagramUrl,
        shortcode: post.instagramShortcode,
        postedAt: post.postedAt?.toISOString() ?? null,
        caption: post.captionText,
        slides: getPublicInstagramMediaAssetUrls(post.mediaAssets),
        video: post.videoUrl,
        saintSlugs: post.saints.map(({ saint }) => saint.slug)
      })),
      // The home page also shows recent posts about a theme instead of a saint.
      ...recentPosts.map((post) => ({
        url: post.url,
        shortcode: null,
        postedAt: post.postedAt ?? null,
        caption: post.caption ?? null,
        slides: post.imageUrls,
        saintSlugs: post.saint ? [post.saint.slug] : []
      }))
    ]
  }, getSiteUrl().origin, { label: formatRelationshipType, reciprocal: getReciprocalRelationshipType });
}, ["kiosk-content"], {
  revalidate: PUBLIC_DATA_CACHE_SECONDS,
  tags: [PUBLIC_CACHE_TAGS.instagram, PUBLIC_CACHE_TAGS.places, PUBLIC_CACHE_TAGS.saints, PUBLIC_CACHE_TAGS.traditions]
});

function getSaintRows() {
  const image = { select: { url: true, focalX: true, focalY: true } } as const;

  return db.saint.findMany({
    where: { status: "published" },
    orderBy: { id: "asc" },
    select: {
      id: true,
      slug: true,
      displayName: true,
      shortDescription: true,
      biographySummary: true,
      eraLabel: true,
      birthDateRaw: true,
      birthYear: true,
      birthMonth: true,
      birthDay: true,
      birthDatePrecision: true,
      samadhiDateRaw: true,
      samadhiYear: true,
      samadhiMonth: true,
      samadhiDay: true,
      samadhiDatePrecision: true,
      primaryImage: image,
      galleryImages: {
        where: { publicVisible: true },
        orderBy: { sortOrder: "asc" },
        take: 1,
        select: { mediaAsset: image }
      },
      places: {
        orderBy: [{ placeType: "asc" }, { id: "asc" }],
        select: { keyLocalityOrder: true, place: { select: { slug: true, name: true } } }
      },
      traditions: {
        orderBy: [{ isPrimary: "desc" }, { id: "asc" }],
        select: { tradition: { select: { slug: true } } }
      }
    }
  });
}

function getPostRows() {
  return db.instagramItem.findMany({
    where: {
      status: { in: [...REVIEWED_MATCHES] },
      mediaAssets: { some: {} },
      OR: [
        { saints: { some: { matchStatus: { in: [...REVIEWED_MATCHES] }, saint: { status: "published" } } } },
        // A reel need not be about one saint. An editor has to have published it.
        { type: "reel", status: "published", videoUrl: { not: null } }
      ]
    },
    orderBy: [{ postedAt: { sort: "desc", nulls: "last" } }, { id: "asc" }],
    select: {
      instagramUrl: true,
      instagramShortcode: true,
      captionText: true,
      postedAt: true,
      videoUrl: true,
      mediaAssets: {
        orderBy: { sortOrder: "asc" },
        select: { cachedUrl: true, sourceUrl: true, variants: true }
      },
      saints: {
        where: { matchStatus: { in: [...REVIEWED_MATCHES] }, saint: { status: "published" } },
        orderBy: [{ isPrimary: "desc" }, { id: "asc" }],
        select: { saint: { select: { slug: true } } }
      }
    }
  });
}
