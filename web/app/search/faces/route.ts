import { getNames } from "@/lib/library";

/** The same as /search/names, with where the small pictures are. For everybody who does not save data. */
export const GET = async () => Response.json(await getNames({ faces: true }), { headers: { "Cache-Control": "max-age=600" } });
