import assert from "node:assert/strict";
import { test } from "node:test";
import { addressOf, isTooMany } from "./limit";
import { problemsOf, wholeLink, type Written } from "./note";

const written = (more: Partial<Written> = {}): Written => ({ message: "The year should be c. 1838.", source: "", name: "", email: "", policy: "accepted", ...more });

test("a note needs words and a yes to the privacy policy, and nothing else", () => {
  assert.deepEqual(problemsOf(written()), {});
  assert.deepEqual(Object.keys(problemsOf(written({ message: "  \n ", policy: "" }))), ["message", "policy"]);
});

test("a link may come without its beginning, but it has to be a link", () => {
  assert.equal(wholeLink(" example.org/a-book "), "https://example.org/a-book");
  assert.equal(wholeLink("http://example.org"), "http://example.org");
  assert.equal(wholeLink("Https://Example.org/A-Book"), "https://Example.org/A-Book");
  assert.equal(wholeLink("HTTPS:/example.org"), "https://example.org");
  assert.equal(wholeLink("  "), "");
  for (const source of ["example.org/a-book", "https://example.org/a?b=c", "https://hi.wikipedia.org/wiki/साईं_बाबा"]) assert.equal(problemsOf(written({ source })).source, undefined, source);
  for (const source of ["not a link at all", "javascript:alert(1)", "https://nowhere", "mailto:somebody@example.org"]) assert.ok(problemsOf(written({ source })).source, source);
});

test("an address that nobody could answer is asked about", () => {
  for (const email of ["", " somebody@example.org ", "first.last+saints@mail.example.co.uk", "o'neil@example.org"]) assert.equal(problemsOf(written({ email })).email, undefined, email);
  for (const email of ["somebody", "somebody@", "somebody@example", "some body@example.org", "a..b@example.org", "@example.org"]) assert.ok(problemsOf(written({ email })).email, email);
});

test("five notes in ten minutes, and then again", ({ mock }) => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const send = () => isTooMany("203.0.113.7");
  assert.deepEqual([send(), send(), send(), send(), send(), send()], [false, false, false, false, false, true]);
  assert.equal(isTooMany("203.0.113.8"), false, "somebody else");
  assert.equal(isTooMany(undefined), false, "nobody can be counted without an address");
  mock.timers.tick(10 * 60 * 1000);
  assert.equal(send(), false);
});

test("the visitor's address is the first that the servers in front hand on", () => {
  assert.equal(addressOf(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" })), "203.0.113.7");
  assert.equal(addressOf(new Headers({ "x-real-ip": "203.0.113.7" })), "203.0.113.7");
  assert.equal(addressOf(new Headers()), undefined);
});
