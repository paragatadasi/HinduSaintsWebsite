import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { countError, countPage, handIn } from "./counting";

const sent: Array<{ to: string; events: unknown[] }> = [];
let handedIn: Array<Promise<void>> = [];
const at = (address: string) => Object.defineProperty(globalThis, "location", { value: new URL(address), configurable: true });
const all = async () => {
  await Promise.all(handedIn);
  return sent.splice(0);
};

Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: { sendBeacon: (to: string, body: Blob) => handedIn.push(body.text().then((text) => void sent.push({ to, ...JSON.parse(text) as { events: unknown[] } }))) > 0 }
});

beforeEach(() => {
  handedIn = [];
  sent.length = 0;
});

test("pages opened soon after one another are handed in together", async ({ mock }) => {
  mock.timers.enable({ apis: ["setTimeout"] });
  at("https://hindusaints.org/saints");
  countPage("/saints");
  countPage("/saints/sri-mirabai");
  mock.timers.tick(4999);
  assert.deepEqual(await all(), []);
  mock.timers.tick(1);
  assert.deepEqual(await all(), [{ to: "/api/telemetry", events: [{ name: "page_view", path: "/saints" }, { name: "page_view", path: "/saints/sri-mirabai" }] }]);
  handIn();
  assert.deepEqual(await all(), [], "there is nothing left");
});

test("nothing is counted on a preview or on the computer of a developer", async () => {
  for (const address of ["http://localhost:3000/", "https://preview.example/saints"]) {
    at(address);
    countPage("/saints");
    countError(new TypeError("no"));
  }
  handIn();
  assert.deepEqual(await all(), []);
});

test("an error says its kind and where in our scripts, never its message", async () => {
  at("https://hindusaints.org/stories/the-potters-test?from=somewhere");
  const broken = Object.assign(new TypeError("somebody@example.org"), { stack: "TypeError: somebody@example.org\n    at x (https://hindusaints.org/_next/static/chunks/0p5e.js:1:204)" });
  countError(broken);
  countError(broken);
  countError(undefined, "https://hindusaints.org/_next/static/chunks/9a.js");
  countError("only words");
  countError(Object.assign(new Error("not ours"), { stack: "Error: not ours\n    at chrome-extension://abc/content.js:1:1" }));
  handIn();
  const path = "/stories/the-potters-test";
  assert.deepEqual((await all())[0].events, [
    { name: "client_error", path, value: "TypeError|/_next/static/chunks/0p5e.js:1:204" },
    { name: "client_error", path, value: "Error|/_next/static/chunks/9a.js" },
    { name: "client_error", path, value: "Error|unknown" }
  ]);
});

test("twenty go at once, because the other side takes no more", async () => {
  at("https://hindusaints.org/");
  for (let page = 0; page < 21; page++) countPage(`/saints/${page}`);
  handIn();
  assert.deepEqual((await all()).map(({ events }) => events.length), [20, 1]);
});
