import { Action } from "@/components/actions/action";
import { Save } from "@/components/actions/save";
import { Band } from "@/components/frame/band";
import { PosterOpening } from "@/components/frame/poster-opening";
import { Slides } from "@/components/pictures/slides";
import { Passages } from "@/components/reading/passages";
import { Prose } from "@/components/reading/prose";
import { Sources } from "@/components/reading/sources";
import type { Story } from "@/lib/library";
import { leadOf } from "@/lib/library/text";
import { sourcesOf } from "@/lib/sources";

/** A story opens with its poster. If its post was painted, its pages come next. */
export function ToRead({ story }: { story: Story }) {
  const { href, title, kind, text, slides, host } = story;
  const item = { href, title, kind };
  return (
    <>
      <PosterOpening reading={story} note={`${text.minutes} min read`} lead={leadOf(story)}>
        {host?.sit && <Action href={host.sit} icon="flower" tone="accent">Sit with <em>{host.shortName}</em></Action>}
      </PosterOpening>
      {slides.length > 0 && <Band><Slides title="In *pictures*" slides={slides} /></Band>}
      <Band width="reading">
        <Passages page={item}><Prose text={text} initial /></Passages>
        <Save item={item} />
        <Sources sources={sourcesOf(story)} />
      </Band>
    </>
  );
}
