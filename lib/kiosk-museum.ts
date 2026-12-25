/**
 * Who stands in which vitrine, for the plan on the entrance screen. Names, vitrine numbers and shelves only:
 * no relics, notes, source records or plans. The plan itself is a file on the tablet.
 *
 * Only for the entrance screen: /api/kiosk/museum answers nobody without KIOSK_MUSEUM_KEY, and no public page
 * may show a vitrine or a shelf.
 */
export const KIOSK_MUSEUM_FORMAT = 1;

export type KioskMuseum = {
  format: typeof KIOSK_MUSEUM_FORMAT;
  /** Changes only when something a visitor could see changes. */
  version: string;
  vitrines: Array<{
    number: string;
    /** `id` is there when the saint has a published page, and only then `shelf`, if one is recorded. */
    saints: Array<{ id?: string; name: string; shelf?: string }>;
  }>;
};

export type MuseumPosition = {
  saintId: string | null;
  current: { kind: string; code: string; shelf?: string | null } | null;
  currentBasis: string;
  /** Set when only a part of the holding was moved, which says nothing about the whole. */
  componentPlacement?: unknown;
  identityChanged: boolean;
  duplicateOfSourceId?: string | null;
};

export type MuseumPerson = { id: string; slug: string; displayName: string; status: string };

/** Only what somebody has confirmed on the spot counts. Plans and older source records do not. */
export function projectKioskMuseum(positions: MuseumPosition[], people: MuseumPerson[], version: (content: string) => string): KioskMuseum {
  const byId = new Map(people.map((person) => [person.id, person]));
  const vitrines = new Map<string, Map<string, KioskMuseum["vitrines"][number]["saints"][number]>>();
  for (const position of positions) {
    if (position.currentBasis !== "confirmed" || position.current?.kind !== "vitrine") continue;
    if (position.componentPlacement || position.identityChanged || position.duplicateOfSourceId) continue;
    const person = position.saintId ? byId.get(position.saintId) : undefined;
    if (!person || person.status === "archived") continue;
    const published = person.status === "published";
    const name = person.displayName.replace(/\s+/g, " ").trim();
    if (!published && !isNameForVisitors(name)) continue;
    const saints = vitrines.get(position.current.code) ?? new Map();
    // Two records can carry the same name. Visitors read it once, and the one with a page wins.
    const shelf = position.current.shelf?.trim().toUpperCase();
    if (published || !saints.has(name)) saints.set(name, published ? { id: person.slug, name, ...(shelf ? { shelf } : {}) } : { name });
    vitrines.set(position.current.code, saints);
  }
  const rows = [...vitrines]
    .sort(([left], [right]) => left.localeCompare(right, "en", { numeric: true }))
    .map(([number, saints]) => ({ number, saints: [...saints.values()].sort((left, right) => left.name.localeCompare(right.name, "en")) }));
  return { format: KIOSK_MUSEUM_FORMAT, version: version(JSON.stringify(rows)), vitrines: rows };
}

/** Records in work sometimes keep a remark or an object where the name belongs. */
export function isNameForVisitors(name: string) {
  return name.length > 2 && !/\?|\bunknown\b|\bSAME\b|\b(relics?|collection|brick|mix|temple)\b/i.test(name);
}
