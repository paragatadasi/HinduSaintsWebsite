import type { Picture } from "@/lib/library/schema";
import { round } from "./framing";

/**
 * What somebody meets when they sit down with a saint: a photograph, and for ten of them a painted place to step into. How
 * sitting works is in app/sit/, which knows nothing of these places. Another one changes this file and nothing else.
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
  /** Where it goes on: always a page of this site, never one of our posts. */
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

/** `again` stands in the names of the paintings that were corrected later. */
const paintingsOf = (place: string, again = "") => [`/art/rooms/${place}-dawn${again}.webp`, `/art/rooms/${place}-dusk${again}.webp`, `/art/rooms/${place}-night${again}.webp`] as const;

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
        title: "Faith and patience",
        text: "He instructed his devotees to help others, love every living being without any discrimination, and develop two important features of character: faith (shraddha) and patience (saburi).",
        link: { href: "/saints/sri-shirdi-sai-baba#faith-and-patience", words: "Read about his teachings" }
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
        title: "The white cranes",
        text: "At the age of six, he experienced his first mystical trance while watching a flock of white cranes moving against a backdrop of dark rainclouds, falling unconscious in ecstasy.",
        link: { href: "/saints/sri-paramahansa-ramakrishna-2#a-divine-child", words: "Read about his childhood" }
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
  },
  // On one evening of the year a great lamp is lit on the summit. It burns there at dusk and at night, and is the lamp of this place.
  "sri-ramana-maharishi": {
    name: "Arunachala",
    waits: "His darshan, and the hill of Arunachala",
    paintings: paintingsOf("arunachala"),
    lamp: { x: 57, y: 20.4 },
    figure: { x: 71, y: 38.5, width: 16, height: 38.5 },
    passages: [
      {
        x: 57, y: 21.8,
        title: "The hill",
        text: "“The mountain of Arunachala is the embodiment of pure Knowledge. To think of It is to be absorbed in It.”",
        link: { href: "/places/arunachala", words: "Visit Arunachala" },
        from: "/saints/sri-ramana-maharishi"
      },
      {
        x: 61.6, y: 52.4,
        title: "He just sits",
        text: "At the feet of Arunachaleswara Temple, he drops everything. Completely. Identity, ambition, voice. What remains is a young man who doesn’t speak, doesn’t ask, doesn’t reach. He just sits. And is.",
        link: { href: "/saints/sri-ramana-maharishi#arrival-at-arunachala", words: "Read about his arrival" }
      },
      {
        x: 48, y: 19,
        title: "A bright meteor",
        text: "Sri Ramana Maharshi slipped out of the body. And then, as if the sky itself wanted to bow, a bright meteor cut its slow arc across the night and disappeared into Arunachala.",
        link: { href: "/saints/sri-ramana-maharishi#maha-nirvana-legacy", words: "Read about that evening" }
      }
    ]
  },
  "sri-swami-vivekananda": {
    name: "Kanyakumari",
    waits: "His darshan, and the rock at Kanyakumari",
    paintings: paintingsOf("kanyakumari"),
    lamp: { x: 59, y: 49.3 },
    figure: { x: 67, y: 32.5, width: 22.5, height: 48.5 },
    passages: [
      {
        x: 59, y: 49.2,
        title: "The goal",
        text: "“Arise, awake, and stop not till the goal is reached.”",
        link: { href: "/saints/sri-swami-vivekananda#final-years-burning-bright-leaving-early", words: "Read about his last years" }
      },
      {
        x: 63.3, y: 78.5,
        title: "The vision",
        text: "One of the key turning points in his life came at Kanyakumari, where he meditated on a rock. He found a clear mission: to spiritually awaken India and share Vedanta with the world.",
        link: { href: "/saints/sri-swami-vivekananda#the-vision-at-kanyakumari", words: "Read about the vision" }
      },
      {
        x: 46.5, y: 30,
        title: "The question",
        text: "As a young seeker, Narendra carried one burning question: “Have you seen God?” Ramakrishna answered with startling simplicity: “Yes, I see Him more clearly than I see you.”",
        link: { href: "/saints/sri-paramahansa-ramakrishna-2", words: "Meet Sri Ramakrishna" },
        from: "/saints/sri-swami-vivekananda"
      }
    ]
  },
  "sri-sarada-devi": {
    name: "Jayrambati",
    waits: "Her darshan, and the village of Jayrambati",
    paintings: paintingsOf("jayrambati", "-3"),
    lamp: { x: 59.6, y: 52 },
    figure: { x: 69.5, y: 39.5, width: 18.5, height: 43 },
    passages: [
      {
        x: 59.6, y: 51.8,
        title: "I have a mother",
        text: "“I am the mother of the wicked, as I am the mother of the virtuous. Never fear. Whenever you are in distress, just say to yourself, ‘I have a mother.’”",
        link: { href: "/stories/amjad-her-son", words: "Read The love of a mother" }
      },
      {
        x: 66.2, y: 74,
        title: "The eight girls",
        text: "Sarada Devi was having her own spiritual awakening — drawn to meditation and murtis of the Divine Mother, having visions of eight girls mysteriously appearing to help her with her chores.",
        link: { href: "/journal/marriages-that-became-missions", words: "Read about their life" }
      },
      {
        x: 46.5, y: 66,
        title: "The Holy Mother",
        text: "After joining Sri Ramakrishna at Dakshineswar in 1872, she lived a life of deep spiritual practice and selfless service.",
        link: { href: "/places/dakshineswar-in", words: "Visit Dakshineswar" },
        from: "/saints/sri-sarada-devi"
      }
    ]
  },
  "sri-lahiri-mahasaya": {
    name: "Varanasi",
    waits: "His darshan, and the ghats of Varanasi",
    paintings: paintingsOf("varanasi", "-2"),
    lamp: { x: 58.3, y: 51.6 },
    figure: { x: 69.4, y: 36, width: 18.6, height: 42.5 },
    passages: [
      {
        x: 58.3, y: 51.4,
        title: "The lamp in the night",
        text: "He assured Abhoya that her child would survive but gave a specific instruction: the baby would be born at night, and an oil lamp must be kept burning until dawn.",
        link: { href: "/journal/women-of-kriya", words: "Read about that night" }
      },
      {
        x: 59.3, y: 31,
        title: "The city of Shiva",
        text: "Varanasi, also called Kashi, is the city of Shiva on the Ganga. Devotees believe that whoever dies here is freed from the round of birth and death.",
        link: { href: "/places/varanasi", words: "Visit Varanasi" }
      },
      {
        x: 63.5, y: 78.5,
        title: "Doing, doing",
        text: "His emphasis was always on direct experience through practice, summed up in his encouragement: “Banat, banat, ban jai!”—“Doing, doing... at last it is done!”",
        link: { href: "/saints/sri-lahiri-mahasaya#the-householder-yogi", words: "Read about the householder yogi" }
      }
    ]
  },
  "sri-meher-baba": {
    name: "Meherabad",
    waits: "His darshan, and the hill of Meherabad",
    paintings: paintingsOf("meherabad"),
    lamp: { x: 55.7, y: 46.8 },
    figure: { x: 67.5, y: 37, width: 19, height: 45 },
    passages: [
      {
        x: 55.7, y: 46.6,
        title: "To wake me up",
        text: "“I am in everyone’s heart; but I sleep there... To wake me up, you should always call me: ‘Baba! Baba! Baba!’”",
        link: { href: "/saints/sri-meher-baba#passing-and-presence", words: "Read about his passing and presence" }
      },
      {
        x: 64.5, y: 45.5,
        title: "Meherabad",
        text: "In 1924, Meher Baba founded Meherabad near Ahmednagar. Children of all castes and faiths lived and learned together freely. Baba saw this as a vision of humanity’s future.",
        link: { href: "/saints/sri-meher-baba#meherabad-and-service", words: "Read about Meherabad" }
      },
      {
        x: 46.5, y: 67,
        title: "Silence",
        text: "On 10 July 1925, Meher Baba entered his silence, which he maintained for the remaining 44 years of his life. When asked how he would teach, he replied: “I have come not to teach, but to awaken.”",
        link: { href: "/saints/sri-meher-baba#silence", words: "Read about his silence" }
      }
    ]
  },
  "sri-neem-karoli-baba": {
    name: "Kainchi",
    waits: "His darshan, and the hills of Kainchi",
    paintings: paintingsOf("kainchi"),
    lamp: { x: 60.5, y: 51.6 },
    figure: { x: 67, y: 37.5, width: 22.5, height: 46 },
    passages: [
      {
        x: 60.5, y: 51.4,
        title: "Temples in the hills",
        text: "In the early 1950s Baba had his first temple in the hills, which he named Hanumangarh, constructed on the Manora hillside. Over the next two decades Maharajji had temples, and in some places ashrams, constructed in Bhumiadhar, Kainchi, and other places.",
        link: { href: "/saints/sri-neem-karoli-baba#maharajji-s-early-life", words: "Read about his life" }
      },
      {
        x: 63.8, y: 78.5,
        title: "The wooden bench",
        text: "As one devotee described, “He gave no discourses; the briefest, simplest stories were his teachings. Usually he sat or lay on a wooden bench wrapped in a plaid blanket while a few devotees sat around him.”",
        link: { href: "/stories/feed-me", words: "Read Feed me!" },
        from: "/saints/sri-neem-karoli-baba"
      },
      {
        x: 47, y: 42.5,
        title: "One family",
        text: "“The whole universe is our home and all residing in it belong to our family.”",
        link: { href: "/saints/sri-neem-karoli-baba#quotes", words: "Read more of his words" }
      }
    ]
  }
};

/** The place to step into. Everybody else is met with their photograph alone. */
export const placeOf = (slug: string): Place | undefined => PLACES[slug];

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

/** The fewer the words, the larger they are. The lines of a verse need room to stay whole. */
export const voiceOf = (words: string) =>
  words.length > 100 || words.includes("\n") ? "type-heading" : words.length > 58 ? "type-chapter" : words.length > 30 ? "type-title" : "type-hero";
