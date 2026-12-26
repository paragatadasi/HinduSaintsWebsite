import type { Picture } from "@/lib/library/schema";
import { round } from "./framing";
import { lineWidth } from "./names";

/**
 * What somebody meets when they sit down with a saint: a photograph, and for four of them a painted place to step into. How
 * sitting works is in app/sit/, which knows nothing of these places. A fifth one changes this file and nothing else.
 */

/** The light over a painted place goes from 0 to 2, and rests at each of these three. */
export const HOURS = ["Dawn", "Dusk", "Night"] as const;

/** One of the lights in a painting, in percent of it, and what is told there. */
export type Passage = {
  x: number;
  y: number;
  title: string;
  /** Taken over from a text of this site, sometimes shortened. Nothing here is told for the first time. */
  text: string;
  /** Where it goes on. */
  link: { href: string; words: string };
  /** The page its words are from, if that is not the one it leads to. A passage is there only while both of them are. */
  from?: string;
};

export type Place = {
  /** "Light over Shirdi" */
  name: string;
  /** Said on the door that leads here (lib/library/doors.ts). */
  waits: string;
  /** The same view at the three hours, so one light turns into the next. */
  paintings: readonly [dawn: `/art/${string}`, dusk: `/art/${string}`, night: `/art/${string}`];
  /** The lamp that burns after dark, and the seated saint, whom no light crosses. In percent of the painting. */
  lamp: { x: number; y: number };
  figure: { x: number; y: number; width: number; height: number };
  passages: Passage[];
};

const paintingsOf = (place: string) => [`/art/rooms/${place}-dawn.webp`, `/art/rooms/${place}-dusk.webp`, `/art/rooms/${place}-night.webp`] as const;

const PLACES: Record<string, Place> = {
  "sri-shirdi-sai-baba": {
    name: "Shirdi",
    waits: "His darshan, and the neem tree in Shirdi",
    paintings: paintingsOf("shirdi"),
    lamp: { x: 61.2, y: 51.6 },
    figure: { x: 69, y: 40, width: 19, height: 42 },
    passages: [
      {
        x: 61.2, y: 51.4,
        title: "Dwarkamai",
        text: "Inside Dwarkamai, Baba kindled a sacred fire (dhuni), whose flame continues to burn to this day.",
        link: { href: "/saints/sri-shirdi-sai-baba#dwarkamai", words: "Read about the sacred fire" }
      },
      {
        x: 81.5, y: 24.2,
        title: "Under the neem tree",
        text: "For some time he lived in Shirdi, meditating motionless under a neem tree, before he left to wander for a year.",
        link: { href: "/saints/sri-shirdi-sai-baba#under-the-neem-tree", words: "Read about his return" }
      },
      {
        x: 49.2, y: 84.5,
        title: "In his words",
        text: "“What is new in the world? Nothing. What is old in the world? Nothing. Everything has always been and will always be.”",
        link: { href: "https://www.instagram.com/p/DP0T9acDPIp/", words: "Hindu Saints, 15 October 2025" }
      }
    ]
  },
  "sri-paramahansa-ramakrishna-2": {
    name: "Dakshineswar",
    waits: "His darshan, and the river at Dakshineswar",
    paintings: paintingsOf("dakshineswar"),
    lamp: { x: 59.1, y: 49.3 },
    figure: { x: 70, y: 38, width: 18, height: 42 },
    passages: [
      {
        x: 59.1, y: 49.2,
        title: "The living presence",
        text: "At the Dakshineswar temple, he lived in intimate communion with the Divine Mother Kali, whom he worshiped not as a distant deity but as a living presence.",
        link: { href: "/places/dakshineswar-in", words: "Visit Dakshineswar" },
        from: "/journal/a-living-tradition"
      },
      {
        x: 68.7, y: 48,
        title: "The Holy Mother",
        text: "Sri Sarada Devi joined him at Dakshineswar in 1872 and lived a life of deep spiritual practice and selfless service.",
        link: { href: "/saints/sri-sarada-devi", words: "Meet Sri Sarada Devi" }
      },
      {
        x: 43.2, y: 14.8,
        title: "The homa bird",
        text: "He told of a bird that lives so high in the sky that its egg hatches while it is still falling. The moment the young bird sees the earth, it turns and flies up to its mother.",
        link: { href: "https://www.instagram.com/reel/DcCqDrrMxAG/", words: "Watch the parable" }
      }
    ]
  },
  "sri-anandamoyi-ma": {
    name: "Manasarovar",
    waits: "Her darshan, and the lake of Manasarovar",
    paintings: paintingsOf("manasarovar"),
    lamp: { x: 66, y: 50.2 },
    figure: { x: 69, y: 37, width: 19, height: 44 },
    passages: [
      {
        x: 66, y: 50,
        title: "Manasarovar",
        text: "When they went to Manasarovar together, Ma began to spontaneously chant the sannyas mantra and offered it to her husband, Bholanath.",
        link: { href: "/journal/marriages-that-became-missions", words: "Read about their life together" }
      },
      {
        x: 61.7, y: 33,
        title: "Hari and Hara",
        text: "When Bholanath protested her chanting of the name Hari, she serenely accepted and chanted the name of Shankara instead. “Hari and Hara are One,” she explained.",
        link: { href: "/saints/sri-ramani-mohan-chakrabarti-later-bholanath", words: "Meet Bholanath" },
        from: "/journal/marriages-that-became-missions"
      },
      {
        x: 47, y: 63,
        title: "When great souls meet",
        text: "When great souls come together, the story of their meeting is its own teaching.",
        link: { href: "/collections/great-encounters-with-anandamayi-ma", words: "Explore divine encounters with Anandamayi Ma" }
      }
    ]
  },
  "sri-sitaramdas-omkarnath": {
    name: "Puri",
    waits: "His darshan, and the shore of Puri",
    paintings: paintingsOf("puri"),
    lamp: { x: 60.4, y: 49 },
    figure: { x: 67, y: 29, width: 24, height: 52 },
    passages: [
      {
        x: 60.4, y: 48.8,
        title: "The command at Puri",
        text: "In the midst of a vow of silence, Jagannath appeared to him with a powerful inner command: “Go, go, go and give the Name.”",
        link: { href: "/journal/in-the-shelter-of-the-name", words: "Read In the shelter of the name" }
      },
      {
        x: 46, y: 69,
        title: "Carrying the Name",
        text: "He spent the rest of his life traveling widely, carrying the Name to people of all walks of life.",
        link: { href: "/collections/lovers-of-the-divine-name", words: "Explore Lovers of the divine name" }
      },
      {
        x: 60.9, y: 24.5,
        title: "Many names",
        text: "He taught that God could be reached by any sincere calling of the Name: “The paths may differ, but He is not different.”",
        link: { href: "/places/puri", words: "Visit Puri" }
      }
    ]
  }
};

/** The place to step into. Everybody else is met with their photograph alone. */
export const placeOf = (slug: string): Place | undefined => PLACES[slug];

/** Where the portrait of the archive is a coloured print, and there is a photograph. */
const PHOTOGRAPHS: Record<string, `/art/${string}`> = {
  "sri-swami-vivekananda": "/art/portraits/sri-swami-vivekananda-photograph.webp"
};
export const photographOf = (slug: string) => PHOTOGRAPHS[slug];

type Measures = Pick<Picture, "width" | "height" | "face" | "focus">;

/** Width by height of the place it fills: on a laptop one side of the page, on a phone the upper half (app/sit/[slug]/room.module.css). */
const SIDE = 4 / 5;
const UPPER = 1.15;
/** How far down the middle of a face lies in it. */
const EYES = 0.38;

/**
 * Where to look in a photograph that fills its place, in percent, as `object-position` counts them. The face comes to the
 * middle, a little above half the height, and a large one further down, so nothing of the head is lost. A picture loses the
 * most of its width on a laptop, and of its height on a phone, so each of them decides about one. Without a measured face the
 * head is thought to be near the top.
 */
export function lookAt({ width, height, face, focus }: Measures) {
  const [x, y, , size] = face ?? [(focus?.x ?? 50) / 100, (focus?.y ?? 25) / 100, 0, 0];
  const higher = UPPER / (width / height);
  const large = size * Math.max(higher, 1);
  return { x: along(x, 0.5, width / height / SIDE), y: along(y, Math.max(EYES, Math.min(large, 1 - large / 2)), higher) };
}

/** Which part of the room that is left over has to lie before the picture, so that `point` of it comes to `wanted`. */
const along = (point: number, wanted: number, times: number) => (times < 1.001 ? 50 : round(Math.min(Math.max((wanted - point * times) / (1 - times), 0), 1) * 100, 1));

/** What a window on a laptop asks for, and how many times larger than its file an old photograph may get before it stops being a face. */
const HIGH = 900;
const MOST = 4.2;

/** For a very small file: how wide its print may be, in pixels. All others fill their side of the page. */
export function widthOfSmall({ width, height }: Measures) {
  const high = Math.min(height, width / SIDE);
  return HIGH / high > MOST ? Math.round(high * SIDE * 2.6) : undefined;
}

/** How large a name may stand there alone. Its longest word has to fit beside the photograph. */
export function voiceOfName(name: string) {
  const longest = Math.max(...name.split(/\s+/).map((word) => lineWidth(word, true)));
  return longest > 6.1 ? "type-title" : longest > 5.1 ? "type-hero" : "type-display";
}

/** The fewer the words, the larger they are. The lines of a verse need room to stay whole. */
export const voiceOf = (words: string) =>
  words.length > 100 || words.includes("\n") ? "type-heading" : words.length > 58 ? "type-chapter" : words.length > 30 ? "type-title" : "type-hero";
