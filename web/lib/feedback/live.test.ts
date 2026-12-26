import assert from "node:assert/strict";
import { test } from "node:test";

// The stage is read once, when the address is loaded.
Object.assign(process.env, { SITE_STAGE: "live", FEEDBACK_URL: "https://inbox.example/notes", FEEDBACK_KEY: "a key" });
const { POST } = await import("@/app/api/feedback/route");

const note = { key: crypto.randomUUID(), category: "correction", message: "A sentence that must not be logged.", source: "", name: "", email: "somebody@example.org", policy: "accepted", company: "", page: "/saints/sri-shirdi-sai-baba" };
const send = () => POST(new Request("https://hindusaints.example/api/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(note) }));

test("the live site hands a note to the inbox, and thanks with its reference", async ({ mock }) => {
  const inbox = mock.method(globalThis, "fetch", async () => Response.json({ reference: "7C4E19AB" }));
  const answer = await send();
  assert.deepEqual([answer.status, await answer.json()], [200, { reference: "7C4E19AB" }]);
  const [address, asked] = inbox.mock.calls[0].arguments as unknown as [string, { headers: Record<string, string>; body: string }];
  assert.equal(address, "https://inbox.example/notes");
  assert.equal(asked.headers.Authorization, "Bearer a key");
  assert.deepEqual(JSON.parse(asked.body), {
    submissionKey: note.key,
    category: "correction",
    message: note.message,
    replyTo: "somebody@example.org",
    pagePath: "/saints/sri-shirdi-sai-baba",
    pageTitle: "Sri Shirdi Sai Baba",
    entityType: "saint",
    entitySlug: "sri-shirdi-sai-baba"
  });
});

test("nobody is thanked for a note that did not arrive, and nothing of it is logged", async ({ mock }) => {
  const logged = mock.method(console, "error", () => {});
  const failures: Array<() => Promise<Response>> = [
    async () => new Response(null, { status: 500 }),
    async () => Response.json({}),
    async () => new Response("<p>Sign in</p>"),
    async () => {
      throw new TypeError("fetch failed");
    }
  ];
  for (const failure of failures) {
    const inbox = mock.method(globalThis, "fetch", failure);
    const answer = await send();
    assert.deepEqual([answer.status, await answer.json()], [503, { failure: "not saved" }]);
    inbox.mock.restore();
  }
  delete process.env.FEEDBACK_KEY;
  assert.equal((await send()).status, 503, "without a key");
  assert.equal(logged.mock.callCount(), 5);
  for (const { arguments: words } of logged.mock.calls) assert.doesNotMatch(String(words), /must not be logged|somebody@/);
});
