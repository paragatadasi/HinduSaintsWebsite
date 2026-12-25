import assert from "node:assert/strict";
import { test } from "node:test";
import { crossingsOf, type Web } from "./crossings";

const web: Web = {
  relations: [
    { between: ["baba", "meher"], account: "One word in a procession." },
    { between: ["meher", "babajan"], account: "A kiss on the forehead." },
    { between: ["ramana", "ma"] }
  ],
  readings: [
    { href: "/stories/shama", saints: ["baba", "shama"] },
    { href: "/collections/sai", saints: ["baba", "babajan"] },
    { href: "/journal/ma", saints: ["ma", "bholanath"] }
  ]
};
const cross = (met: string[], read: string[] = []) => crossingsOf({ met, read }, web).map(({ kind, ends, by }) => [kind, ...ends, by].filter(Boolean).join(" "));

test("two people who are connected cross directly", () => {
  assert.deepEqual(cross(["meher", "baba"]), ["relation meher baba"]);
});

test("somebody both are connected with is a crossing, until they were met", () => {
  assert.deepEqual(cross(["babajan", "baba"]), ["person babajan baba meher"]);
  assert.deepEqual(cross(["meher", "babajan", "baba"]), ["relation meher babajan", "relation meher baba", "reading babajan baba /collections/sai"]);
});

test("two stories cross in a person", () => {
  assert.deepEqual(cross([], ["/collections/sai", "/stories/shama", "/journal/ma"]), ["readings /collections/sai /stories/shama baba"]);
});

test("a relation nobody has written about comes last, and one life alone crosses nothing", () => {
  assert.deepEqual(cross(["ma", "ramana", "meher", "baba"]), ["relation meher baba", "relation ma ramana"]);
  assert.deepEqual(cross(["baba"], ["/stories/shama"]), []);
});
