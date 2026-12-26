import { Action } from "@/components/actions/action";
import { Morph } from "@/components/pictures/morph";
import { Poster } from "@/components/pictures/poster";
import { Lean } from "@/components/type/lean";
import type { Reading } from "@/lib/library/records";
import { toWatch } from "@/lib/params";
import { Introduced, Introduction } from "./introduced";
import { ReadingShelf } from "./shelf";

const GO_ON = { Story: "Read the story", Film: "Watch the film", Journal: "Read the essay", Collection: "Open the collection" };

/** What is told about a place or a tradition, or in a collection. One or two begin here with their first words, more stand as a wall. */
export function Stories({ readings, headed }: { readings: Reading[]; headed?: boolean }) {
  if (readings.length > 2) return <ReadingShelf title="*Stories*" readings={readings} />;
  if (!readings.length) return null;
  return (
    <Introduced label="Stories" headed={headed}>
      {readings.map((reading) => (
        <Introduction
          key={reading.href}
          sheet={<Morph of="reading" slug={reading.slug}><Poster reading={reading} /></Morph>}
          words={reading.opening ? <Lean>{reading.opening}</Lean> : undefined}
          action={<Action href={reading.kind === "Film" ? toWatch(reading.href) : reading.href} arrow="right" tone="accent">{GO_ON[reading.kind]}</Action>}
        />
      ))}
    </Introduced>
  );
}
