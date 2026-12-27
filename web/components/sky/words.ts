/** What connects two lives, in words that never say more than somebody recorded. */
import type { Relation, RelationKind } from "@/lib/library/records";

/** What each kind of line stands for, in the order in which they are listed. */
export const KINDS: Record<RelationKind, string> = {
  meeting: "A meeting",
  teacher: "Teacher and devotee",
  family: "Family",
  lineage: "One lineage",
  identification: "Revered as one",
  association: "A connection"
};

/** What a kind is, where its name leaves it open. */
export const MEANT: Partial<Record<RelationKind, string>> = {
  identification: "Devotees see one in the other. The portrait has a second ring.",
  association: "Something else joins them: a vision, a friendship, a song."
};

const WITH: Record<RelationKind, string> = {
  meeting: "A meeting with",
  teacher: "A bond of teacher and devotee with",
  family: "Of one family with",
  lineage: "Of one lineage with",
  identification: "Revered as one with",
  association: "A connection with"
};

/** The archive's own word is more exact, where it is of the same kind as what somebody wrote later. */
const EXACT: Partial<Record<RelationKind, RegExp>> = {
  teacher: /^(guru|disciple|teacher|devotee)$/i,
  family: /^(husband|wife|father|mother|parent|child|son|daughter|brother|sister)$/i,
  association: /^contemporary$/i
};

type Bond = Pick<Relation, "kind" | "as">;

function exactly({ kind, as }: Bond, slug: string) {
  const word = as?.[slug];
  return word && EXACT[kind]?.test(word) ? word : undefined;
}

const inOneHousehold = ({ kind, as }: Bond, slug: string) => kind === "association" && as?.[slug] === "Household";

/** What somebody is to the other person of a relation, in two or three words: "Disciple", "A meeting". */
export function bondOf(relation: Bond, slug: string): string {
  return inOneHousehold(relation, slug) ? "One household" : (exactly(relation, slug) ?? KINDS[relation.kind]);
}

/** The same with the name of the other: "Disciple of Hazrat Babajan", "A meeting with Shirdi Sai Baba". */
export function bondWith(relation: Bond, slug: string, other: string): string {
  const word = exactly(relation, slug);
  if (word) return `${word} of ${other}`;
  return `${inOneHousehold(relation, slug) ? "Of one household with" : WITH[relation.kind]} ${other}`;
}

/** What connects two people in a few words, for a way that leads over several. As long as nobody has found any, it is the kind. */
export const inBrief = ({ brief, kind }: Pick<Relation, "brief" | "kind">) => brief ?? `${KINDS[kind]}.`;

/** Where a relation is known from as long as nobody has written about it. */
export function recordedAs(relation: Bond, slug: string): string {
  if (relation.kind === "identification") return "Named in the archive as an incarnation.";
  return exactly(relation, slug) || inOneHousehold(relation, slug) || relation.kind !== "association" ? "Named so in the archive." : "Named in the archive.";
}

/** "Meher Baba", "Meher Baba and Narayan Maharaj". */
export const listed = (names: string[]) => new Intl.ListFormat("en-GB").format(names);
