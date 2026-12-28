/**
 * What the entrance screen shows: a compact, published-only copy of the archive.
 *
 * The website serves this at /api/kiosk/content and the Android app stores it,
 * with its images, on the tablet. Every `src` is a public path on this site
 * ("/media/…"). The app derives its own sizes from it, so nothing here depends
 * on the tablet.
 *
 * Museum and relic data must never be added to this contract.
 */
export const KIOSK_CONTENT_FORMAT = 1;

export type KioskImage = {
  src: string;
  /** Where the face is, in percent of width and height. */
  focus?: { x: number; y: number };
};

export type KioskSaint = {
  id: string;
  name: string;
  /** Name without "Sri", "Swami" and similar, for A to Z order. */
  sortName: string;
  /** Ready to show, for example "1398–1518" or "Samadhi 1998". Absent while dates are in review. */
  dates?: string;
  /** Years are negative before the common era. */
  born?: number;
  samadhi?: number;
  about?: string;
  portrait?: KioskImage;
  places: Array<{ id: string; name: string }>;
  traditions: string[];
  /** Reviewed relationships only. `as` is what the other saint is to this one, for example "Guru". */
  related: Array<{ id: string; as?: string }>;
};

export type KioskTradition = {
  id: string;
  name: string;
  about?: string;
  saints: string[];
};

export type KioskPlace = {
  id: string;
  name: string;
  scope: "state" | "place";
  latitude: number;
  longitude: number;
  saints: string[];
};

export type KioskStory = {
  /** Instagram shortcode. */
  id: string;
  url: string;
  postedAt?: string;
  caption?: string;
  /** Slide images in reading order. */
  slides: string[];
  /** The film of a reel, an MP4 this site stores. Its only slide is then the still. */
  video?: string;
  /** Published saints the post is about, main one first. Empty for theme posts. */
  saints: string[];
};

/**
 * The years a visitor reads. The detailed birth and samadhi years win over the free-text era label,
 * because the label is typed separately and sometimes contradicts them. A year nobody knows for certain says so.
 */
export function kioskDates(era: string | null | undefined, born: number | undefined, samadhi: number | undefined, uncertain: { born?: boolean; samadhi?: boolean } = {}) {
  if (born !== undefined && samadhi !== undefined && born > 0 && samadhi > born) {
    return `${uncertain.born ? "c. " : ""}${born}–${uncertain.samadhi ? "c. " : ""}${samadhi}`;
  }
  const label = era?.trim();
  if (!label || /review|unknown/i.test(label)) return undefined;
  return label.replace(/^samadhi\b/i, "Samadhi").replace(/^b\.\s*/i, "Born ");
}

export type KioskContent = {
  format: typeof KIOSK_CONTENT_FORMAT;
  /** Changes only when something a visitor could see changes. */
  version: string;
  site: string;
  saints: KioskSaint[];
  traditions: KioskTradition[];
  places: KioskPlace[];
  /** Newest first. */
  stories: KioskStory[];
};
