import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

// The stage is read once, when the address is loaded. An inbox is set here too, and must never hear from a preview.
const folder = await mkdtemp(join(tmpdir(), "feedback-"));
const file = join(folder, "notes.jsonl");
Object.assign(process.env, { SITE_STAGE: "preview", FEEDBACK_FILE: file, FEEDBACK_URL: "https://inbox.example/notes", FEEDBACK_KEY: "a key" });
const { POST } = await import("@/app/api/feedback/route");
after(() => rm(folder, { recursive: true }));

const note = (more: object = {}) => ({ key: crypto.randomUUID(), category: "correction", message: "The year should be c. 1838.", source: "", name: "", email: "", policy: "accepted", company: "", ...more });
const send = (body: unknown, headers: Record<string, string> = {}) =>
  POST(new Request("https://preview.example/api/feedback", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }));
const kept = async () => (await readFile(file, "utf8").catch(() => "")).split("\n").filter(Boolean).map((line) => JSON.parse(line));

test("a preview keeps notes in its own file, and never sends them on", async ({ mock }) => {
  const inbox = mock.method(globalThis, "fetch", async () => Response.json({ reference: "FROM THE INBOX" }));
  const answer = await send(note({ source: "example.org/a-book", name: " A reader ", page: "/saints/sri-shirdi-sai-baba" }));
  assert.equal(answer.status, 200);
  const { reference } = await answer.json();
  const [first, ...others] = await kept();
  assert.equal(others.length, 0);
  assert.match(reference, /^[0-9A-F]{8}$/);
  assert.deepEqual({ ...first, submissionKey: "", at: "" }, {
    reference,
    at: "",
    submissionKey: "",
    category: "correction",
    message: "The year should be c. 1838.",
    supportingSourceUrl: "https://example.org/a-book",
    name: "A reader",
    pagePath: "/saints/sri-shirdi-sai-baba",
    pageTitle: "Sri Shirdi Sai Baba",
    entityType: "saint",
    entitySlug: "sri-shirdi-sai-baba"
  });
  assert.equal((await stat(file)).mode & 0o777, 0o600, "nobody else on this computer can read it");
  assert.equal(inbox.mock.callCount(), 0);
});

test("the same note sent twice is kept once", async () => {
  const before = (await kept()).length;
  const twice = note();
  const [one, two] = [await (await send(twice)).json(), await (await send(twice)).json()];
  assert.equal(one.reference, two.reference);
  assert.equal((await kept()).length, before + 1);
});

test("a page that is not ours is not written down", async () => {
  await send(note({ page: "/saints/nobody" }));
  assert.equal("pagePath" in (await kept()).at(-1), false);
});

test("what a form would not send is refused, and nothing of it is kept", async () => {
  const before = (await kept()).length;
  const refused: Array<[string, unknown]> = [
    ["an empty note", note({ message: "  " })],
    ["without a yes", note({ policy: "" })],
    ["a machine that fills in every field", note({ company: "Example Ltd." })],
    ["a topic nobody offers", note({ category: "anything" })],
    ["too long", note({ message: "a".repeat(5001) })],
    ["a field that is not in the form", note({ status: "published" })],
    ["a script for a link", note({ source: "javascript:alert(1)" })],
    ["not JSON", "message=hello"],
    ["nothing", ""],
    ["without an end", JSON.stringify(note({ message: "a".repeat(100_000) }))]
  ];
  for (const [what, body] of refused) assert.equal((await send(body)).status, 400, what);
  assert.equal((await send(note(), { "content-type": "text/plain" })).status, 415, "what another website could send without asking");
  assert.equal((await kept()).length, before);
});

test("the sixth note in ten minutes has to wait", async () => {
  const from = { "x-forwarded-for": "203.0.113.9" };
  const answers: number[] = [];
  for (let count = 0; count < 6; count++) answers.push((await send(note(), from)).status);
  assert.deepEqual(answers, [200, 200, 200, 200, 200, 429]);
});
