import type { Metadata } from "next";
import { Action } from "@/components/actions/action";
import { Medallion } from "@/components/pictures/medallion";
import { Morph } from "@/components/pictures/morph";
import { SourceLine } from "@/components/reading/source-line";
import { Afloat } from "@/components/water/afloat";
import { getArt, getSaint, pickSaints } from "@/lib/library";
import type { Profile, Saint } from "@/lib/library";
import styles from "./pond.module.css";
import { Pond } from "./pond";

export const metadata: Metadata = {
  title: "The Lotus Pond",
  description: "Imagine the mud at the bottom of the pond. A lotus takes root there."
};

/** Who sits at the water's edge. The first one is there already when somebody comes. */
const COMPANIONS = [
  "sri-shirdi-sai-baba", "sri-paramahansa-ramakrishna-2", "sri-sarada-devi", "sri-anandamoyi-ma", "sri-ramani-mohan-chakrabarti-later-bholanath",
  "sri-rang-avadhoot", "sri-guru-arjan-dev-ji", "sri-kuladananda-brahmachari", "sri-samarth-ramdas", "sri-swami-vivekananda", "sri-chaitanya-mahaprabhu",
  "rupa-goswami", "sri-vijay-krishna-goswami", "sri-sitaramdas-omkarnath", "sri-haridas-thakur", "sri-gondavalekar-maharaj", "sri-lahiri-mahasaya",
  "sri-yogmaya-devi", "mahavatar-kriya-babaji", "vallabhacharya"
];

export default async function LotusPondPage() {
  const saints = await pickSaints(COMPANIONS);
  const painting = await getArt("/art/scenes/lotus-pond.webp");
  return (
    <Pond
      painting={painting.src}
      saints={await Promise.all(saints.map(async (saint, index) => ({
        slug: saint.slug,
        name: saint.shortName,
        face: <Medallion portrait={saint.portrait} name={saint.name} ground={saint.ground} size="100%" printed />,
        beside: <Companion saint={saint} words={(await getSaint(saint.slug))?.words[0]} first={index === 0} />
      })))}
    >
      <p className="type-caps">A meditation</p>
      <h1 className="type-display">The Lotus <em>Pond</em></h1>
      <div className={`type-body ${styles.meditation}`}>
        <p>Imagine the mud at the bottom of the pond. A lotus takes root there. Its stem grows through the dark water until, one morning, its petals open to the light.</p>
        <p>We grow this way, too. What in your life has helped you turn towards the light?</p>
      </div>
      <blockquote className={styles.verse}>
        <p className="type-lead" lang="sa-Latn"><em>padma-patram ivāmbhasā</em></p>
        <p className="type-body">Like a lotus leaf untouched by water.</p>
        <Action href="https://vedabase.io/en/library/bg/5/10/" tone="quiet">Bhagavad Gītā 5.10</Action>
      </blockquote>
    </Pond>
  );
}

/** The one somebody sits beside. Their words only if the library has some. */
const Companion = ({ saint, words, first }: { saint: Saint; words?: Profile["words"][number]; first: boolean }) => (
  <>
    <Morph of="saint" slug={saint.slug}><Afloat saint={saint} size="100%" first={first} /></Morph>
    <h2 className="type-chapter">{saint.shortName}</h2>
    {words && <blockquote><p className="type-body"><em>“{words.text}”</em></p><SourceLine source={words.source} /></blockquote>}
    <Action href={`/sit/${saint.slug}`} line>Sit with {saint.shortName}</Action>
  </>
);
