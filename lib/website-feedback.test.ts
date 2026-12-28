import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { POST } from "@/app/api/website/feedback/route";

const key = "only-an-example-for-this-test";
const saint = { id: "saint-1", slug: "sri-shirdi-sai-baba", displayName: "Sri Shirdi Sai Baba" };

type Row = Record<string, unknown> & { id: string };
const inbox = new Map<string, Row>();
let broken = false;

// Stands in for the database: lib/db.ts takes the client that is there already.
Object.assign(globalThis, {
  prisma: {
    feedbackSubmission: {
      findUnique: async ({ where }: { where: { submissionKey: string } }) => inbox.get(where.submissionKey) ?? null,
      upsert: async ({ where, create }: { where: { submissionKey: string }; create: Record<string, unknown> }) => {
        if (broken) throw new Error(`Could not write ${JSON.stringify(create)}`);
        const row = inbox.get(where.submissionKey) ?? { ...create, id: `note-${randomUUID()}` };
        inbox.set(where.submissionKey, row);
        return row;
      }
    },
    saint: { findFirst: async ({ where }: { where: { slug: string } }) => (where.slug === saint.slug ? saint : null) }
  }
});

test.beforeEach(() => {
  process.env.FEEDBACK_INBOX_KEY = key;
  broken = false;
});

/** As web/lib/feedback/deliver.ts writes it. */
const note = (more: Record<string, unknown> = {}) => ({ submissionKey: randomUUID(), category: "correction", message: "The year should be c. 1838.", ...more });
const post = (body: BodyInit, headers: Record<string, string> = {}) => POST(new Request("https://example.org/api/website/feedback", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}`, ...headers },
  body
}));
const send = (body: unknown, headers?: Record<string, string>) => post(JSON.stringify(body), headers);

test("a note of the new website gets into the inbox, with its saint", async () => {
  const sent = note({
    supportingSourceUrl: "https://example.org/a",
    name: "A Tester",
    replyTo: "tester@example.org",
    pagePath: "/saints/sri-shirdi-sai-baba",
    pageTitle: "Sri Shirdi Sai Baba",
    entityType: "saint",
    entitySlug: saint.slug
  });
  const answer = await send(sent);
  const { id, ...row } = inbox.get(sent.submissionKey)!;

  assert.equal(answer.status, 200);
  assert.deepEqual(await answer.json(), { reference: id.slice(-8).toUpperCase() });
  assert.deepEqual(row, {
    submissionKey: sent.submissionKey,
    category: "correction",
    message: "The year should be c. 1838.",
    supportingSourceUrl: "https://example.org/a",
    submitterName: "A Tester",
    submitterEmail: "tester@example.org",
    pagePath: "/saints/sri-shirdi-sai-baba",
    pageTitle: "Sri Shirdi Sai Baba",
    entityType: "saint",
    entityId: saint.id,
    entitySlug: saint.slug
  });
});

test("a page that this database does not know keeps its path and its title", async () => {
  for (const page of [
    { pagePath: "/stories/feed-me", pageTitle: "Feed me!" },
    { pagePath: "/saints/guru-angad-dev-ji", pageTitle: "Guru Angad Dev", entityType: "saint", entitySlug: "guru-angad-dev-ji" }
  ]) {
    const sent = note(page);
    await send(sent);
    const row = inbox.get(sent.submissionKey)!;
    assert.deepEqual([row.entityType, row.entityId, row.pagePath, row.pageTitle], ["page", undefined, page.pagePath, page.pageTitle]);
  }
});

test("the same note sent twice is one note with one reference", async () => {
  const sent = note();
  const before = inbox.size;
  const references = await Promise.all([send(sent), send(sent), send(sent)].map(async (answer) => (await (await answer).json()).reference));

  assert.equal(inbox.size, before + 1);
  assert.equal(new Set(references).size, 1);
});

test("without the right key there is nothing here", async () => {
  const before = inbox.size;
  for (const authorization of ["", key, `Basic ${key}`, `Bearer ${key}x`]) {
    const answer = await send(note(), { Authorization: authorization });
    assert.equal(answer.status, 404);
    assert.equal(await answer.text(), "");
  }
  for (const none of [undefined, "", "short"]) {
    if (none === undefined) delete process.env.FEEDBACK_INBOX_KEY;
    else process.env.FEEDBACK_INBOX_KEY = none;
    assert.equal((await send(note(), { Authorization: `Bearer ${none ?? ""}` })).status, 404);
  }
  assert.equal(inbox.size, before);
});

test("what is not a proper note is refused, and the log names only its fields", async (context) => {
  const log = context.mock.method(console, "warn", () => {});
  const before = inbox.size;

  assert.equal((await post("message=x", { "Content-Type": "application/x-www-form-urlencoded" })).status, 415);
  assert.equal((await post("{")).status, 400);
  assert.equal((await send(note({ message: "x".repeat(70_000) }))).status, 413);
  for (const wrong of [
    { message: "  " },
    { message: "x".repeat(5001) },
    { category: "praise" },
    { submissionKey: "1" },
    { replyTo: "private-words" },
    { supportingSourceUrl: "javascript:alert(1)" },
    { status: "resolved" }
  ]) assert.equal((await send(note(wrong))).status, 400, JSON.stringify(wrong).slice(0, 60));

  assert.equal(inbox.size, before);
  const logged = log.mock.calls.flatMap(({ arguments: words }) => words).join("\n");
  assert.match(logged, /replyTo/);
  assert.doesNotMatch(logged, /private-words|1838/);
});

test("a note that could not be saved gets no reference, and its words stay out of the log", async (context) => {
  const log = context.mock.method(console, "error", () => {});
  broken = true;
  const answer = await send(note());

  assert.equal(answer.status, 503);
  assert.equal("reference" in await answer.json(), false);
  assert.doesNotMatch(log.mock.calls.flatMap(({ arguments: words }) => words).join("\n"), /1838/);
});

test("a flood is stopped, and a note that arrived before is still known", async () => {
  const first = note();
  const { reference } = await (await send(first)).json();
  const answers = [];
  for (let count = 0; count < 100; count += 1) answers.push((await send(note())).status);

  assert.equal(answers[50], 200);
  assert.equal(answers.at(-1), 429);
  assert.deepEqual(await (await send(first)).json(), { reference });
});
