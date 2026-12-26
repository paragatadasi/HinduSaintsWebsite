import clsx from "clsx";
import type { Metadata } from "next";
import { PageLink } from "@/components/actions/page-link";
import { TextLink } from "@/components/actions/text-link";
import { Band } from "@/components/frame/band";
import { Crop } from "@/components/pictures/crop";
import { Picture } from "@/components/pictures/picture";
import { Prose } from "@/components/reading/prose";
import { Lean } from "@/components/type/lean";
import { getArt, pickSaints } from "@/lib/library";
import { SITE } from "@/lib/site";
import styles from "./about.module.css";
import { Opening } from "./opening";

export const metadata: Metadata = { title: "About", description: SITE.description };

/** Old photographs, left as they are. Whoever is not published yet is not among them. */
const FACES = {
  "sri-anandamoyi-ma": "/art/scenes/about-anandamayi-ma.webp",
  "sri-swami-vivekananda": "/art/scenes/about-vivekananda.webp",
  "sri-sitaramdas-omkarnath": "/art/scenes/about-sitaramdas.webp",
  "sri-ramani-mohan-chakrabarti-later-bholanath": "/art/scenes/about-bholanath.webp",
  "sri-gondavalekar-maharaj": "/art/portraits/sri-gondavalekar-maharaj.webp"
} as const;

const VISION = `
We imagine a place where you can meet and fall in love with saints from across the vast span of Sanātana Dharma—and follow that trail of love to your own Satguru.

You might begin with a story, discover a teaching, then follow a thread from one saint’s life into another.`;

const STORY = `
In 2025, our community at [Shree Peetha Nilaya ashram](https://www.shreepeethanilaya.org/) wanted to give our beloved Guruji something special for his birthday.

Guruji had asked us to contemplate the lives of the saints every day. What if we helped one another do that by sharing the life of a saint each day on Instagram?

On Guru Purnima that year, we launched [@hindu_saints](https://www.instagram.com/hindu_saints/). We had no idea how far that little offering would reach.`;

const DEDICATION = "This project is offered in devotion to our beloved Guruji, Paramahamsa Vishwananda. His simple message—*Just Love*—guides everything we do.";

export default async function AboutPage() {
  const saints = await pickSaints(Object.keys(FACES));
  const faces = await Promise.all(saints.map(async ({ slug, shortName, href }) => ({ slug, name: shortName, href: href!, picture: await getArt(FACES[slug as keyof typeof FACES]) })));
  const [baba, lahiri] = await pickSaints(["sri-shirdi-sai-baba", "sri-lahiri-mahasaya"]);
  const [morgaon, varanasi] = await Promise.all([getArt("/art/prints/morgaon-2.webp"), getArt("/art/prints/varanasi-2.webp")]);
  const ways = [
    { href: "/saints", name: "Saints", words: "Explore the lives of realized souls from across traditions.", picture: <Crop of={faces[0].picture} framing="face" sizes="12rem" decorative /> },
    { href: "/traditions", name: "Traditions", words: "Enter living lineages and the teachings they carry.", picture: <Picture of={morgaon} fill sizes="12rem" decorative /> },
    { href: "/map", name: "Map", words: "Discover places connected to saints and seekers.", picture: <Picture of={varanasi} fill sizes="12rem" decorative /> }
  ];
  return (
    <>
      <Opening
        faces={faces}
        title="Honoring saints from the Hindu tradition *and beyond*"
        lead={<>The Hindu Saints Archive is the online home of <TextLink href={SITE.instagram}>@hindu_saints</TextLink>. It brings together lives, traditions, places and teachings in one contemplative home&#8288;—made for seekers, students and the simply curious.</>}
      />

      <Band id="vision">
        <Chapter over="Our vision" title="An invitation into the *grace of the saints*" words={VISION} centred bright />
      </Band>

      <Band ground="linen">
        <div className={styles.story}>
          <Chapter over="Our story" title="A community *offering*" words={STORY} />
          <div className={styles.album}>
            {[baba, lahiri].map(({ slug, href, shortName, portrait }) => (
              <PageLink key={slug} href={href!} className={styles.taken}>
                <span className={styles.figure}><Picture of={portrait!} fill sizes="(width < 720px) 44vw, 19rem" decorative /></span>
                <span className="type-action"><em>{shortName}</em></span>
              </PageLink>
            ))}
          </div>
        </div>
      </Band>

      {/* Words alone, until the team has its own picture. Nobody else makes one. */}
      <Band>
        <Chapter over="Our Guruji" title="Grounded in *grace*" words={DEDICATION} centred />
      </Band>

      <Band>
        <Chapter over="What you’ll find here" title="Three ways into a *vast tradition*" centred />
        <ul className={styles.ways}>
          {ways.map(({ href, name, words, picture }) => (
            <li key={href}>
              <PageLink href={href} className={styles.way}>
                <span className={styles.round}>{picture}</span>
                <strong className="type-heading"><span className={styles.line}>{name}</span></strong>
                <span className="type-body">{words}</span>
              </PageLink>
            </li>
          ))}
        </ul>
      </Band>

      <Band ground="forest" label="A wish">
        <p className={styles.wish}><span className="type-title accent" lang="sa">ॐ</span><span className="type-title"><Lean>May every story become a *doorway*</Lean></span></p>
      </Band>
    </>
  );
}

/** One thought of this page: what it is about, its name, and two or three paragraphs. */
function Chapter({ over, title, words, centred, bright }: { over: string; title: string; words?: string; centred?: boolean; /** The leaning words are red. */ bright?: boolean }) {
  return (
    <div className={clsx(styles.chapter, centred && styles.centred, bright && styles.bright)}>
      <p className="type-caps accent">{over}</p>
      <h2 className="type-title"><Lean>{title}</Lean></h2>
      {words && <Prose text={{ markdown: words }} />}
    </div>
  );
}
