/**
 * What `generateStaticParams` returns for a shelf of records. Next wants at least one address, also on a day when nothing
 * is published yet. That one does not exist, and says so like every other unknown address.
 */
export const paramsOf = (records: Array<{ slug: string }>) => (records.length ? records.map(({ slug }) => ({ slug })) : [{ slug: "nothing-yet" }]);

/** For links that say "Watch": the film begins as soon as its page is there (components/pictures/film.tsx). */
export const toWatch = (href: string) => `${href}#watch`;

/** Whose page an address opens: "/saints/kabir#life" is about "kabir". Of Home, nobody's. */
export const slugOf = (href: string) => href.split(/[?#]/)[0].split("/").at(-1) || undefined;
