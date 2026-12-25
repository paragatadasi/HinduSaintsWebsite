import { Action } from "@/components/actions/action";
import { Save } from "@/components/actions/save";
import { Band } from "@/components/frame/band";
import { Crop } from "@/components/pictures/crop";
import { Morph } from "@/components/pictures/morph";
import { Picture } from "@/components/pictures/picture";
import { Passages } from "@/components/reading/passages";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import { PageOpening } from "@/components/type/page-opening";
import { fillsCover } from "@/lib/design/framing";
import { vars } from "@/lib/design/vars";
import type { Story } from "@/lib/library";
import { firstWords } from "@/lib/library/text";
import styles from "./to-read.module.css";

/** A story opens with its painting. While that is small, the person of the story opens it, and the painting closes it. */
export function ToRead({ story }: { story: Story }) {
  const { slug, href, title, kind, over, opening, text, picture, source } = story;
  const saint = whoseStory(story);
  const opensWide = picture.width >= 480;
  const portrait = !opensWide && saint?.portrait && fillsCover(saint.portrait) ? saint.portrait : undefined;
  const item = { href, title, kind };
  return (
    <>
      <PageOpening
        title={title}
        over={[over, `${text.minutes} min read`].filter(Boolean).join(" · ")}
        lead={opening === firstWords(text.markdown) ? undefined : opening}
      >
        <Morph name={`reading-${slug}`}>
          {opensWide
            ? <div className={styles.painting} style={vars({ "--own": `${picture.width}px` })}><Picture of={picture} sizes="(width < 720px) 90vw, 50rem" first /></div>
            : <div className={styles.portrait}>{portrait ? <Crop of={portrait} framing="circle" sizes="16rem" first /> : <Picture of={picture} fill sizes="16rem" first />}</div>}
        </Morph>
        {saint && <Action href={`/sit/${saint.slug}`} tone="accent">Sit with <em>{saint.shortName}</em></Action>}
      </PageOpening>
      <Band width="reading">
        <Passages page={item}><Prose text={text} initial={hasRoom(text.markdown)} /></Passages>
        {/* The small artwork closes the text, unless it shows the person of the portrait again. */}
        {portrait && !picture.face && <div className={styles.picture} style={vars({ "--own": `${picture.width}px` })}><Picture of={picture} sizes="16rem" /></div>}
        <Save item={item} />
        <Sources sources={source ? [source] : []} />
      </Band>
    </>
  );
}

/** A large letter needs some lines beside it. "Jai Guru" alone has none. */
const hasRoom = (markdown: string) => markdown.trim().split("\n\n")[0].length > 80;

/** The small line often names whose story it is. Otherwise it belongs to the first person in it. */
function whoseStory({ over, saints }: Story) {
  const people = saints.filter(({ href }) => href);
  return people.find(({ name, shortName }) => over === name || over === shortName) ?? people[0];
}
