import { getNames } from "@/lib/library";

/** What the search in the header can find (components/frame/search-bar.tsx). Built once, like a page, and like every page only from what its stage may show. */
export const GET = async () => Response.json(await getNames({ faces: false }), { headers: { "Cache-Control": "max-age=600" } });
