import { z } from "zod";
import { plain } from "@/lib/design/titles";
import { deliver, type Note } from "@/lib/feedback/deliver";
import { addressOf, isTooMany } from "@/lib/feedback/limit";
import { LONGEST, problemsOf, TOPICS, wholeLink } from "@/lib/feedback/note";
import { getLines } from "@/lib/library";

/** What the form sends. `company` is a field nobody sees: only a machine fills it in. */
const Sent = z.strictObject({
  key: z.uuid(),
  category: z.enum(TOPICS.map(({ value }) => value)),
  message: z.string().max(LONGEST.message),
  source: z.string().max(LONGEST.source),
  name: z.string().max(LONGEST.name),
  email: z.string().max(LONGEST.email),
  policy: z.literal("accepted"),
  company: z.literal(""),
  page: z.string().max(500).optional()
});

/** More than the longest note needs, in any script. */
const LARGEST = 40_000;

const KINDS = { saints: "saint", places: "place", traditions: "tradition" } as const;

/** Takes a note from the feedback form (components/feedback/). It answers with a reference, and only when the note has arrived. */
export async function POST(request: Request) {
  // A browser never sends this from another website without asking first, and nobody here says yes to that.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 415 });
  const sent = Sent.safeParse(await read(request));
  if (!sent.success || Object.keys(problemsOf(sent.data)).length) return Response.json({ failure: "unclear" }, { status: 400 });
  if (isTooMany(addressOf(request.headers))) return Response.json({ failure: "too many" }, { status: 429 });
  try {
    return Response.json({ reference: await deliver(await noteOf(sent.data)) });
  } catch (error) {
    // Why it failed, and never what somebody wrote.
    console.error("A note could not be delivered:", error instanceof Error ? error.message : "unknown");
    return Response.json({ failure: "not saved" }, { status: 503 });
  }
}

async function noteOf({ key, category, message, source, name, email, page }: z.infer<typeof Sent>): Promise<Note> {
  const given = (text: string) => text.trim() || undefined;
  return { submissionKey: key, category, message: message.trim(), supportingSourceUrl: given(wholeLink(source)), name: given(name), replyTo: given(email), ...(await aboutOf(page)) };
}

/** Which page a note is about. Only pages of ours are written down. */
async function aboutOf(page?: string) {
  const [line] = await getLines([{ href: page }]);
  if (!line) return {};
  const [, section, slug] = line.href.split("/");
  const entityType = KINDS[section as keyof typeof KINDS];
  return { pagePath: line.href, pageTitle: plain(line.title), ...(entityType && { entityType, entitySlug: slug }) };
}

/** Nobody can fill the memory of the server with one endless note. */
async function read({ body }: Request): Promise<unknown> {
  const decoder = new TextDecoder();
  let text = "";
  for await (const piece of body ?? []) {
    text += decoder.decode(piece, { stream: true });
    if (text.length > LARGEST) return;
  }
  try {
    return JSON.parse(text);
  } catch {
    return;
  }
}
