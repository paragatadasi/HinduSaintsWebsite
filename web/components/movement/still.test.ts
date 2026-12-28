import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { whenStill } from "./still";

/** A page that somebody scrolls, and a clock that only goes on when it is told to. */
function page(t: TestContext) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const target = new EventTarget(), of = (name: "addEventListener" | "removeEventListener") => target[name].bind(target);
  Object.assign(globalThis, { window: globalThis, addEventListener: of("addEventListener"), removeEventListener: of("removeEventListener") });
  const off = new AbortController();
  let still = false;
  const waits = (async () => {
    await whenStill(off.signal);
    still = true;
  })();
  return { off, waits, scroll: () => target.dispatchEvent(new Event("scroll")), pass: async (time: number) => { t.mock.timers.tick(time); await Promise.resolve(); await Promise.resolve(); return still; } };
}

test("a page that nobody scrolls rests after a moment", async (t) => {
  const { pass } = page(t);
  assert.equal(await pass(100), false);
  assert.equal(await pass(80), true);
});

test("every step of the scroll begins the wait anew", async (t) => {
  const { pass, scroll } = page(t);
  for (let step = 0; step < 40; step++) {
    assert.equal(await pass(100), false);
    scroll();
  }
  assert.equal(await pass(170), true);
});

test("whoever leaves the page does not wait any longer", async (t) => {
  const { off, waits } = page(t);
  off.abort();
  await waits;
});
