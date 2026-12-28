import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { altInGallery, altOfPortrait, asOne, dateOf, faceSquare, mainFace, pickPixels, readPlacePage, readSaintPage, saysMore, slugOf, tidied, toMarkdown, withoutContacts, withoutOurRelics } from "./pull-archive";

const fact = (label: string, value: string) => `<div class="fact"><strong>${label}</strong><div class="fact__value">${value}</div></div>`;
/** Next.js sends its data in pieces, and may cut them anywhere. */
const sent = (data: string) => [data.slice(0, 40), data.slice(40)].map((piece) => `<script>self.__next_f.push([1,${JSON.stringify(piece)}])</script>`).join("");

test("a saint's page has full dates, sources and more pictures", () => {
  const page = readSaintPage(`<main>${fact("Era", "<span>1898–1968</span>")}${fact("Birth date", "12 November 1898")}
    <ul class="source-list">
      <li id="source-1"><a class="source-list__link" href="https://example.org/?a=1&amp;b=2"><svg><path d="M0 0"></path></svg>
        <div class="source-list__content"><h3>A Saint&#x27;s Life<svg></svg></h3><p>Letters to disciples</p><p class="source-meta">A. Author · 1970</p></div></a></li>
      <li id="source-2"><div class="source-list__link"><div class="source-list__content"><h3>An old book</h3></div></div></li>
    </ul></main>${sent(`{"images":[{"url":"/media/a.jpg","alt":"A Saint","credit":"$undefined"},{"url":"/media/b.jpg","alt":"A Saint","caption":"His [old] temple"}],"saintName":"A Saint"}`)}`);
  assert.equal(page.era, "1898–1968");
  assert.equal(page.born, "12 November 1898");
  assert.equal(page.samadhi, undefined);
  assert.equal(page.life, undefined);
  assert.deepEqual(page.sources, [
    { title: "A Saint's Life", href: "https://example.org/?a=1&b=2", note: "Letters to disciples\nA. Author · 1970" },
    { title: "An old book", href: undefined, note: undefined }
  ]);
  assert.deepEqual(page.images.map(({ url, caption, credit }) => [url, caption, credit]), [["/media/a.jpg", undefined, undefined], ["/media/b.jpg", "His [old] temple", undefined]]);
});

test("a place's page names its saints, and links outside of it do not count", () => {
  const page = `<nav><a href="/saints/of-the-day">Today</a></nav><main><h1 class="page-title">Bodh  Gaya</h1><article><a href="/saints/buddha">Buddha</a></article></main>`;
  assert.deepEqual(readPlacePage(page), { name: "Bodh Gaya", region: undefined, saints: ["buddha"] });
});

test("a place says in which state it lies, or in which other country", () => {
  const regionOf = (where: string) => readPlacePage(`<main><h1>Atla</h1><p class="lede">Atla is a reviewed place in ${where} associated with 1 published saint.</p></main>`).region;
  assert.equal(regionOf("West Bengal, India"), "West Bengal");
  assert.equal(regionOf("Firozabad, Uttar Pradesh, India"), "Uttar Pradesh");
  assert.equal(regionOf("Kumamoto Prefecture, Japan"), "Japan");
  assert.equal(regionOf("India"), undefined);
});

test("a biography becomes Markdown whose largest headings are chapters", () => {
  assert.equal(toMarkdown(`<h1>Early  life</h1><p>Born in <strong>Pune</strong> &amp; raised <em>there</em>.</p><h2>School</h2><ul><li>One</li><li>Two</li></ul><blockquote><p>Be still.</p></blockquote>`),
    "## Early life\n\nBorn in **Pune** & raised *there*.\n\n### School\n\n- One\n- Two\n\n> Be still.");
  assert.equal(toMarkdown(`<p>See <a href="https://example.org/a" rel="noreferrer">this page</a>, <u>all of it</u>, and 2 * 3.</p>`), "See [this page](https://example.org/a), all of it, and 2 \\* 3.");
});

test("a poem keeps its lines, and a heading stays on one", () => {
  assert.equal(toMarkdown("<blockquote>\n<p>Rise, <em>it is dawn<br/>\n<!-- -->Let me</em> see your face</p>\n<p>— A saint<br></p></blockquote>"), "> Rise, *it is dawn\\\n> Let me* see your face\n> \n> — A saint");
  assert.equal(toMarkdown("<h2>His last<br/>song</h2>"), "## His last song");
});

test("a paragraph that begins with a number is no list", () => {
  assert.equal(toMarkdown("<p>1. The bull</p><p>- so he said</p><ol><li>One</li></ol>"), "1\\. The bull\n\n\\- so he said\n\n1. One");
});

test("a long account counts only when it says more than the short one", () => {
  assert.equal(saysMore("He lived\n\nin Pune.", "He lived in Pune. He was loved."), false);
  assert.equal(saysMore("He lived in Pune for forty years.", "He lived in Pune."), true);
  assert.equal(saysMore("He lived in Pune."), true);
});

test("a date keeps its words, and is uncertain where they say so", () => {
  assert.deepEqual(dateOf("12 November 1898", 1898), { text: "12 November 1898", year: 1898, uncertain: undefined });
  for (const text of ["ca 563 BCE", "about 1480", "15th Century", "1850's", "Early 1900s", "1511/13"]) assert.equal(dateOf(text, undefined)?.uncertain, true, text);
  for (const text of ["2020/08/03", "May 1929", "1595 -06-19", "1861, Bengal"]) assert.equal(dateOf(text, undefined)?.uncertain, undefined, text);
  for (const text of [undefined, "", "Unknown", "N.A.", "Still alive", "09.05."]) assert.equal(dateOf(text, undefined), undefined);
  assert.equal(dateOf("2021-08-??", 2021)?.text, "August 2021");
});

test("nobody's private number comes along with a biography", () => {
  assert.equal(withoutContacts("He served the cows.\n\nContact Person: Somebody, priest\nPhone: 000 000\nBirth: 1908"), "He served the cows.\n\nBirth: 1908");
  assert.equal(withoutContacts("His first contact with the guru came late."), "His first contact with the guru came late.");
});

test("what the museum keeps does not come along with a post", () => {
  assert.equal(withoutOurRelics("He left his body in 1950. Today, his relics are in the Saints of India Museum at @theashram_spn, a reminder.\n\nHe is remembered."), "He left his body in 1950.\n\nHe is remembered.");
  assert.equal(withoutOurRelics("He built temples for sacred relics.\n\n@theashram_spn"), "He built temples for sacred relics.\n\n@theashram_spn");
});

test("an alt says as much as the site knows", () => {
  assert.equal(altOfPortrait("Sri Mayamma portrait", "Sri Mayamma"), "Portrait of Sri Mayamma");
  assert.equal(altOfPortrait("Sri Mayamma feeding a dog", "Sri Mayamma"), "Sri Mayamma feeding a dog");
  assert.equal(altInGallery({ url: "", alt: "Sri Anandi Bai", caption: "Radha Vallabh Temple, Vrindavan" }), "Radha Vallabh Temple, Vrindavan");
  for (const caption of ["2020-02-10 20.48.36", "Babaji-portrait3.jpg", undefined]) assert.equal(altInGallery({ url: "", alt: "Sri Anandi Bai", caption }), "Sri Anandi Bai");
});

test("of several faces, the one the editors point at wins over a slightly larger one", () => {
  const [left, right] = [[0.2, 0.3, 0.2, 0.2], [0.8, 0.3, 0.22, 0.22]] as Array<[number, number, number, number]>;
  const size = { width: 1000, height: 1000 };
  assert.equal(mainFace([right, left], size, { x: 20, y: 30 }), left);
  assert.equal(mainFace([left, right], size), right);
  assert.equal(mainFace([], size), undefined);
});

test("the square around a face stays inside the picture", () => {
  assert.deepEqual(faceSquare({ width: 1000, height: 1000, face: [0.5, 0.4, 0.1, 0.2] }), { left: 290, top: 200, width: 420, height: 420 });
  assert.deepEqual(faceSquare({ width: 1000, height: 1000, face: [0.1, 0.05, 0.1, 0.2] }), { left: 0, top: 0, width: 420, height: 420 });
  assert.deepEqual(faceSquare({ width: 600, height: 900, focus: { x: 50, y: 30 } }), { left: 0, top: 0, width: 600, height: 600 });
});

test("a cover's colour is read from single pixels, not from a mixture", async () => {
  const lightWhereTheAppLooks = Buffer.from(Array.from({ length: 200 * 200 }, (_, index) => (index % 200) % 8 === 4 && Math.floor(index / 200) % 8 === 4 ? 255 : 0));
  const face = await sharp(lightWhereTheAppLooks, { raw: { width: 200, height: 200, channels: 1 } }).jpeg({ quality: 100 }).toBuffer();
  assert.ok((await pickPixels(face)).every((value) => value > 240));
});

test("a second full stop is one too many, and three of them are meant", () => {
  assert.equal(tidied("The third incarnation of Dattatreya.. Born to a devout couple"), "The third incarnation of Dattatreya. Born to a devout couple");
  assert.equal(tidied("He fell silent... Then he sang.  \r\nAll night."), "He fell silent... Then he sang.\nAll night.");
});

test("a tradition with two names comes once, with everybody who belongs to either", () => {
  const traditions = [{ id: "sri-sampradaya", saints: ["b", "c"] }, { id: "sri-vaishnava", saints: ["a", "b"] }, { id: "varkari", saints: ["c"] }];
  assert.deepEqual(asOne(traditions), [{ id: "sri-vaishnava", saints: ["a", "b", "c"] }, { id: "varkari", saints: ["c"] }]);
});

test("a saint has the name of our address, whatever the CMS says", () => {
  assert.deepEqual(["sri-paramahansa-ramakrishna-2", "sri-paramahamsa-yogananda", "sri-shirdi-sai-baba"].map((id) => slugOf("saints", id)), ["sri-ramakrishna-paramahamsa", "sri-paramahansa-yogananda", "sri-shirdi-sai-baba"]);
  // Nobody belongs to a place that leads to the list, and nothing is called "null".
  assert.equal(slugOf("places", "almora"), "almora");
});
