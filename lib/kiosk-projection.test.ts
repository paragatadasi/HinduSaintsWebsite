import assert from "node:assert/strict";
import test from "node:test";
import { projectKioskContent, type KioskRows, type KioskSaintRow } from "./kiosk-projection";
import { formatRelationshipType, getReciprocalRelationshipType } from "./saint-relationships";

const wording = { label: formatRelationshipType, reciprocal: getReciprocalRelationshipType };
const project = (rows: Partial<KioskRows>) => projectKioskContent(
  { saints: [], traditions: [], relationships: [], places: [], stories: [], ...rows },
  "https://hindusaints.example",
  wording
);

function saint(slug: string, fields: Partial<KioskSaintRow> = {}): KioskSaintRow {
  return {
    id: `id-${slug}`,
    slug,
    displayName: slug,
    shortDescription: null,
    biographySummary: null,
    eraLabel: null,
    birthDateRaw: null,
    birthYear: null,
    birthMonth: null,
    birthDay: null,
    birthDatePrecision: null,
    samadhiDateRaw: null,
    samadhiYear: null,
    samadhiMonth: null,
    samadhiDay: null,
    samadhiDatePrecision: null,
    primaryImage: null,
    galleryImages: [],
    places: [],
    traditions: [],
    ...fields
  };
}

test("saints are listed by name without honorifics and carry only what a visitor may read", () => {
  const { saints } = project({
    saints: [
      saint("b", {
        displayName: "Sri Tukaram",
        shortDescription: " A poet. ",
        eraLabel: "1598-1650",
        birthDateRaw: "1598",
        samadhiDateRaw: "9 March 1650",
        primaryImage: { url: "/media/media/tukaram.jpg", focalX: 40, focalY: 20 },
        places: [{ keyLocalityOrder: null, place: { slug: "dehu", name: "Dehu" } }]
      }),
      saint("a", { displayName: "Swami Rama" })
    ]
  });

  assert.deepEqual(saints.map(({ name }) => name), ["Swami Rama", "Sri Tukaram"]);
  assert.deepEqual(saints[1], {
    id: "b",
    name: "Sri Tukaram",
    sortName: "Tukaram",
    dates: "1598–1650",
    born: 1598,
    samadhi: 1650,
    about: "A poet.",
    portrait: { src: "/media/media/tukaram.jpg", focus: { x: 40, y: 20 } },
    places: [{ id: "dehu", name: "Dehu" }],
    traditions: [],
    related: []
  });
  assert.deepEqual(saints[0], { id: "a", name: "Swami Rama", sortName: "Rama", places: [], traditions: [], related: [] });
});

test("detailed dates win over an era label that contradicts them, and dates in review stay out", () => {
  const { saints } = project({
    saints: [
      saint("wrong-label", { eraLabel: "1987-1963", birthDateRaw: "8 September 1887", samadhiDateRaw: "14 July 1963" }),
      saint("before-common-era", { eraLabel: "Dates in review", birthDateRaw: "ca 563 BCE", birthYear: 563, samadhiDateRaw: "ca 483 BCE" })
    ]
  });
  const byId = new Map(saints.map((item) => [item.id, item]));

  assert.equal(byId.get("wrong-label")?.dates, "1887–1963");
  assert.equal(byId.get("before-common-era")?.dates, undefined);
  assert.equal(byId.get("before-common-era")?.born, -563);
  assert.equal(byId.get("before-common-era")?.samadhi, -483);
});

test("a year that is only roughly known says so, each for itself", () => {
  const { saints } = project({
    saints: [
      saint("both", { birthDateRaw: "c. 1498", samadhiDateRaw: "c. 1547" }),
      saint("one", { birthDateRaw: "c. 1498", samadhiDateRaw: "9 March 1547" })
    ]
  });
  const dates = new Map(saints.map((item) => [item.id, item.dates]));

  assert.equal(dates.get("both"), "c. 1498–c. 1547");
  assert.equal(dates.get("one"), "c. 1498–1547");
});

test("traditions follow the public rules: archived ones never appear, unreviewed ones show only their name", () => {
  const member = (slug: string) => ({ tradition: { slug } });
  const { saints, traditions } = project({
    saints: [saint("a", { traditions: [member("open"), member("draft"), member("gone")] })],
    traditions: [
      { slug: "open", name: "Open", status: "published", shortDescription: "Reviewed text" },
      { slug: "draft", name: "Draft", status: "draft", shortDescription: "Unreviewed text" },
      { slug: "gone", name: "Gone", status: "archived", shortDescription: "Old text" },
      { slug: "empty", name: "Empty", status: "published", shortDescription: null }
    ]
  });

  assert.deepEqual(saints[0].traditions, ["open", "draft"]);
  assert.deepEqual(traditions, [
    { id: "draft", name: "Draft", saints: ["a"] },
    { id: "open", name: "Open", about: "Reviewed text", saints: ["a"] }
  ]);
});

test("relationships read from both sides, closest first, and never lead to an unpublished saint", () => {
  const { saints } = project({
    saints: [saint("disciple"), saint("guru"), saint("friend")],
    relationships: [
      { fromSaintId: "id-disciple", toSaintId: "id-friend", relationshipType: "contemporary" },
      { fromSaintId: "id-disciple", toSaintId: "id-guru", relationshipType: "guru" },
      { fromSaintId: "id-disciple", toSaintId: "id-hidden", relationshipType: "guru" }
    ]
  });
  const related = (id: string) => saints.find((item) => item.id === id)?.related;

  assert.deepEqual(related("disciple"), [{ id: "guru", as: "Guru" }, { id: "friend", as: "Contemporary" }]);
  assert.deepEqual(related("guru"), [{ id: "disciple", as: "Disciple" }]);
});

test("stories need stored images, keep their newest-first order and name only published saints", () => {
  const story = (shortcode: string, postedAt: string, slides: string[], saintSlugs: string[] = []) => ({
    url: `https://www.instagram.com/p/${shortcode}/`, shortcode, postedAt, caption: null, slides, saintSlugs
  });
  const { stories } = project({
    saints: [saint("a")],
    stories: [
      story("older", "2026-01-01T00:00:00.000Z", ["/media/1.jpg"], ["a", "hidden", "a"]),
      story("newer", "2026-02-01T00:00:00.000Z", ["/media/2.jpg", "https://scontent.cdninstagram.com/v/3.jpg?oe=1"]),
      story("expiring", "2026-03-01T00:00:00.000Z", ["https://scontent.cdninstagram.com/v/4.jpg?oe=1"]),
      { ...story("older", "2026-01-01T00:00:00.000Z", ["/media/9.jpg"]), shortcode: null }
    ]
  });

  assert.deepEqual(stories.map(({ id, saints, slides }) => ({ id, saints, slides })), [
    { id: "newer", saints: [], slides: ["/media/2.jpg"] },
    { id: "older", saints: ["a"], slides: ["/media/1.jpg"] }
  ]);
});

test("places without a published saint are left out", () => {
  const place = { slug: "puri", name: "Puri", placeScope: "place" as const, latitude: 19.8, longitude: 85.8 };
  const { places } = project({
    saints: [saint("a")],
    places: [{ ...place, saints: [{ slug: "a" }, { slug: "hidden" }] }, { ...place, slug: "empty", saints: [{ slug: "hidden" }] }]
  });

  assert.deepEqual(places.map(({ id, saints }) => ({ id, saints })), [{ id: "puri", saints: ["a"] }]);
});

test("the version changes with the content and with nothing else", () => {
  const rows = [saint("a"), saint("b")];
  const version = project({ saints: rows }).version;

  assert.equal(project({ saints: [...rows].reverse() }).version, version);
  assert.notEqual(project({ saints: [saint("a", { shortDescription: "New" }), saint("b")] }).version, version);
});

test("a reel carries its film only while this site stores it", () => {
  const story = { shortcode: null, postedAt: null, caption: null, slides: ["/media/still.jpg"], saintSlugs: [] };
  const { stories } = project({
    stories: [
      { ...story, url: "https://www.instagram.com/reel/kept/", video: "/media/instagram-video/kept.mp4" },
      { ...story, url: "https://www.instagram.com/reel/expiring/", video: "https://scontent.cdninstagram.com/film.mp4" },
      { ...story, url: "https://www.instagram.com/p/picture/", video: null }
    ]
  });
  assert.equal(stories.find(({ id }) => id === "kept")?.video, "/media/instagram-video/kept.mp4");
  assert.ok(stories.filter(({ id }) => id !== "kept").every((entry) => !("video" in entry)));
});
