/**
 * Where two paths cross: what connects two lives somebody has met, or two stories they have read. It is found on the
 * visitor's own device from what the library knows, so nobody is ever told whom they met.
 */

/** What the library knows about connections, as small as it can be sent. */
export type Web = {
  relations: Array<{ between: [string, string]; account?: string }>;
  /** Stories, essays and collections by their address, with everybody who is in them. */
  readings: Array<{ href: string; saints: string[] }>;
};

export type Crossing = {
  /**
   * relation  two people who are connected
   * person    two people, and somebody both are connected with
   * reading   two people who are in one story
   * readings  two stories with one person in both
   */
  kind: "relation" | "person" | "reading" | "readings";
  /** Two slugs, or two addresses of readings. */
  ends: [string, string];
  /** Who or what lies between them. Absent when they are connected directly. */
  by?: string;
  /** What is known about it, in the words of the library. */
  accounts: string[];
};

/** Everything that crosses, the newest encounters first, and what can be told before what is merely recorded. */
export function crossingsOf({ met, read }: { met: string[]; read: string[] }, { relations, readings }: Web): Crossing[] {
  const between = (one: string, other: string) => relations.find((relation) => relation.between.includes(one) && relation.between.includes(other));
  const people = [...new Set(relations.flatMap((relation) => relation.between))].filter((person) => !met.includes(person));

  const lives = pairs(met).flatMap((ends): Crossing[] => {
    const relation = between(...ends);
    if (relation) return [{ kind: "relation", ends, accounts: relation.account ? [relation.account] : [] }];
    const someone = people.find((person) => ends.every((end) => between(person, end)?.account));
    if (someone) return [{ kind: "person", ends, by: someone, accounts: ends.map((end) => between(someone, end)!.account!) }];
    const together = readings.find(({ saints }) => ends.every((end) => saints.includes(end)));
    return together ? [{ kind: "reading", ends, by: together.href, accounts: [] }] : [];
  });
  const texts = pairs(read).flatMap((ends): Crossing[] => {
    const [one, other] = ends.map((end) => readings.find(({ href }) => href === end)?.saints ?? []);
    const shared = one.find((person) => other.includes(person));
    return shared ? [{ kind: "readings", ends, by: shared, accounts: [] }] : [];
  });

  const told = (crossing: Crossing) => crossing.accounts.length > 0;
  return [...lives.filter(told), ...texts, ...lives.filter((crossing) => !told(crossing))];
}

const pairs = <T>(all: T[]) => all.flatMap((one, index) => all.slice(index + 1).map((other): [T, T] => [one, other]));
