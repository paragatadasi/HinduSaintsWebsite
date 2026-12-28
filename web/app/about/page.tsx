import type { Metadata } from "next";
import { TextLink } from "@/components/actions/text-link";
import { Band } from "@/components/frame/band";
import { LargeSun } from "@/components/frame/large-sun";
import { Prose } from "@/components/reading/prose";
import { Lean } from "@/components/type/lean";
import { shared } from "@/lib/share";
import { SITE } from "@/lib/site";
import styles from "./about.module.css";
import { Opening } from "./opening";
import { Strips } from "./strips";

export const generateMetadata = async (): Promise<Metadata> => ({ title: "About", description: SITE.description, openGraph: await shared("about") });

const STORY = [
  "In 2025, our community at [Shree Peetha Nilaya ashram](https://www.shreepeethanilaya.org/) wanted to give our beloved Guruji something special for his birthday.",
  "Guruji had asked us to contemplate the lives of the saints every day. What if we helped one another do that by sharing the life of a saint each day on Instagram?",
  `On Guru Purnima that year, we launched [@hindu_saints](${SITE.instagram}). We had no idea how far that little offering would reach.`
];

const INVITATION = `
We imagine a place where you can meet and fall in love with saints from across the vast span of Sanātana Dharma—and follow that trail of love to your own Satguru.

You might begin with a story, discover a teaching, then follow a thread from one saint’s life into another.`;

/** Just Love: whom this archive is offered to, what it is, how it began and what it wishes. The header and the ten saints lead on. */
export default function AboutPage() {
  return (
    <>
      <Opening />

      <Band id="purpose">
        <div className={styles.purpose}>
          <h2 className="type-display"><Lean>Honoring saints from the Hindu tradition *and beyond.*</Lean></h2>
          <p className="type-lead">
            The Hindu Saints Archive is the online home of <TextLink href={SITE.instagram}>@hindu_saints</TextLink>. It brings together lives, traditions, places and
            teachings in one contemplative home&#8288;—made for seekers, students and the simply curious.
          </p>
        </div>
      </Band>

      <Strips />

      <Band>
        <h2 className="type-title"><Lean>A community *offering.*</Lean></h2>
        <div className={styles.story}>{STORY.map((markdown) => <div key={markdown}><Prose text={{ markdown }} /></div>)}</div>
      </Band>

      <Band ground="linen">
        <div className={styles.invitation}>
          <h2 className="type-display"><Lean>An invitation into the *grace of the saints.*</Lean></h2>
          <Prose text={{ markdown: INVITATION }} />
        </div>
      </Band>

      <div className={styles.end}><LargeSun><p className="type-hero"><Lean>May every story become a *doorway.*</Lean></p></LargeSun></div>
    </>
  );
}
