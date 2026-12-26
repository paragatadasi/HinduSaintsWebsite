import { Action } from "@/components/actions/action";
import { Save } from "@/components/actions/save";
import { Band } from "@/components/frame/band";
import { PosterOpening } from "@/components/frame/poster-opening";
import { Passages } from "@/components/reading/passages";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import type { Story } from "@/lib/library";
import { firstWords } from "@/lib/library/text";
import { sourcesOf } from "@/lib/sources";

/** A story opens with its poster. */
export function ToRead({ story }: { story: Story }) {
  const { href, title, kind, opening, text } = story;
  const saint = whoseStory(story);
  const item = { href, title, kind };
  return (
    <>
      <PosterOpening reading={story} note={`${text.minutes} min read`} lead={opening === firstWords(text.markdown) ? undefined : opening}>
        {saint && <Action href={`/sit/${saint.slug}`} tone="accent">Sit with <em>{saint.shortName}</em></Action>}
      </PosterOpening>
      <Band width="reading">
        <Passages page={item}><Prose text={text} initial /></Passages>
        <Save item={item} />
        <Sources sources={sourcesOf(story)} />
      </Band>
    </>
  );
}

/** The small line often names whose story it is. Otherwise it belongs to the first person in it. */
function whoseStory({ over, saints }: Story) {
  const people = saints.filter(({ href }) => href);
  return people.find(({ name, shortName }) => over === name || over === shortName) ?? people[0];
}
