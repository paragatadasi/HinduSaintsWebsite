/**
 * Keeps the design in one place. `npm run design:check` fails when a stylesheet has a colour, a font or a length of its
 * own, when a component styles inline, or when words on a ground are too faint to read. It also finds an effect that
 * could return something by accident, and a rule that would slow down every page. AGENTS.md explains the rules.
 */
import { globSync, readFileSync } from "node:fs";

/** The only two files that may contain raw values. */
const SOURCES = ["styles/tokens.css", "styles/fonts.css"];
const WIDTHS = ["720px", "1080px"];

const problems: string[] = [];
const read = (pattern: string) => globSync(pattern, { exclude: ["node_modules/**", ".next/**"] }).map((file) => ({ file, text: readFileSync(file, "utf8") }));
const styles = read("{app,components,styles}/**/*.css");
const components = read("{app,components}/**/*.tsx");

/** What stands in @media (hover: hover), and the rest left blank, so the numbers of the lines stay right. */
const HOVERS = /@media \(hover: hover\) \{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g;
const blank = (part: string) => part.replace(/[^\n]/g, " ");
const onlyHovers = (css: string) => {
  let end = 0;
  return [...css.matchAll(HOVERS)].map(({ 0: block, index }) => {
    const before = blank(css.slice(end, index));
    end = index + block.length;
    return before + block;
  }).join("");
};

function find(file: string, text: string, pattern: RegExp, why: string) {
  for (const match of text.matchAll(pattern)) problems.push(`${file}:${text.slice(0, match.index).split("\n").length}  ${match[0].trim().slice(0, 60)}  ${why}`);
}

for (const { file, text } of styles.filter((style) => !SOURCES.includes(style.file))) {
  // Comments may say what they like. Their lines stay, so the numbers in the report are right.
  const css = text.replace(/\/\*[\s\S]*?\*\//g, blank);
  const rules = css.replace(/@media[^{]*/g, (media) => " ".repeat(media.length)).replace(/\.unseen \{[^}]*\}/, (rule) => rule.replace(/[^\n]/g, " "));
  find(file, rules, /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab)\((?!from (?:var|black))[^)]*\)/gi, "a colour belongs in styles/tokens.css");
  find(file, rules, /(?<=:[^;{]*)\b(?:white|red|gold|gray|grey|blue|green|brown|orange|ivory|beige)\b(?=[^{]*;)/g, "a colour belongs in styles/tokens.css");
  find(file, rules, /(?<![\w-])\d*\.?\d+(?:px|rem)\b/g, "a length belongs in styles/tokens.css (em, %, cqw and fr are fine here)");
  find(file, rules, /[\d.]+[sld]vh\b/g, "old phones do not know this unit. calc(100 * var(--svh)) works everywhere (styles/tokens.css)");
  // A file that asks for it has another way for browsers without it.
  if (!/@supports not [^{]*\bmod\(/.test(css)) find(file, rules, /(?<![\w-])(?:mod|rem|round)\(/g, "is only known since 2024. z-index and an <integer> round by themselves (components/movement/deck.module.css)");
  find(file, rules, /font-family:(?!\s*var)[^;]*/g, "there is one family, and it is in the type tokens");
  find(file, css.replace(HOVERS, blank), /[^\s{},]*:hover[^{,]*/g, "belongs into @media (hover: hover). On a touch screen it would stay after the finger has gone");
  find(file, onlyHovers(css), /[^{}\n]*:hover[^{}]*\{[^}]*(?<![\w-])(?:scale|translate|rotate|transform)\s*:[^;}]*/g, "moves something while the page slides below a mouse that lies still, just when it needs all it has for the scroll. [data-pointed] says that a mouse has gone there (components/frame/answers-hand.tsx)");
  find(file, rules, /(?<![\w.-])(?:html|:root|body)[^\s:,{]*:has\([^{]*/g, "is asked again whenever anything is added to a page, and the browser looks at all of it anew. Mark the page instead (lib/design/mark-page.ts)");
  for (const [media] of css.matchAll(/@media[^{]*\d+px[^{]*/g)) if (![...media.matchAll(/\d+px/g)].every(([width]) => WIDTHS.includes(width))) problems.push(`${file}  ${media.trim()}  only ${WIDTHS.join(" and ")} change the layout`);
}

for (const { file, text: code } of components) {
  const text = code.replace(/\/\*[\s\S]*?\*\/|\/\/ .*/g, (comment) => comment.replace(/[^\n]/g, " "));
  find(file, text, /style=\{(?![^}]*vars\(|measures\b)[^}]*/g, "styles belong in the stylesheet. style={vars({…})} hands over a measurement");
  find(file, text, /[←→↑↓↗›‹»«](?=[^"\n]*<)/g, "Georgia has no arrows. Use <Icon>");
  find(file, text, /<img\b/g, "use <Picture> or <Crop>");
  find(file, text, /use(?:Layout)?Effect\(\(\) => (?!\{|\(\) =>)[^\n]*/g, "give the effect braces. In Chrome scrollTo() returns a Promise, and React would call that when the page is left");
  if (file.startsWith("app/")) find(file, text, /from "next\/(?:link|image)"/g, "use <Action> or <PageLink>, <Picture> or <Crop>");
}

// A misspelt token is simply ignored by the browser, so it is looked for here.
const defined = new Set([...styles, ...components].flatMap(({ text }) => [...text.matchAll(/(--[a-z][\w-]*)"?\s*:|@property (--[\w-]+)/g)].map((match) => match[1] ?? match[2])));
for (const { file, text } of styles) for (const [use, name, fallback] of text.matchAll(/var\((--[\w-]+)(,)?/g)) if (!defined.has(name) && !fallback) problems.push(`${file}  ${use})  is defined nowhere`);

// @property counts for the whole site, also for a file that has never heard of it: a length under such a name is ignored.
const numbers = new Set(styles.flatMap(({ text }) => [...text.matchAll(/@property (--[\w-]+) \{[^}]*<(?:number|integer)>/g)].map(([, name]) => name)));
for (const { file, text } of styles) for (const [use, name, value] of text.matchAll(/(--[\w-]+):\s*([^;}]+)/g)) if (numbers.has(name) && /\d(?:[a-z]+|%)/.test(value)) problems.push(`${file}  ${use}  is a plain number on the whole site (@property ${name}). Give the length another name`);

const tokens = readFileSync("styles/tokens.css", "utf8");
for (const [, ground, block] of tokens.matchAll(/\[data-ground="(\w+)"\] \{([^}]*)\}/g)) {
  const colour = (name: string) => block.match(new RegExp(`--${name}: (#\\w{6})`))![1];
  for (const words of ["text", "quiet", "accent"]) for (const paper of ["surface", "raised"]) {
    const contrast = contrastOf(colour(words), colour(paper));
    if (contrast < 4.5) problems.push(`styles/tokens.css  ${words} on ${paper} of ${ground} has a contrast of ${contrast.toFixed(2)}, and needs 4.5`);
  }
  // Nothing is written on it, but the ring around a film lies there.
  const ring = block.includes("--pale") ? contrastOf(tokens.match(/--shade: (#\w{6})/)![1], colour("pale")) : 3;
  if (ring < 3) problems.push(`styles/tokens.css  a ring on pale of ${ground} has a contrast of ${ring.toFixed(2)}, and needs 3`);
}

function contrastOf(one: string, other: string) {
  const [low, high] = [one, other].map((hex) => [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
    .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0)).toSorted((left, right) => left - right);
  return (high + 0.05) / (low + 0.05);
}

console.log(`${styles.length} stylesheets, ${components.length} components: ${problems.length ? `${problems.length} to fix\n\n${problems.map((problem) => `  ${problem}`).join("\n")}` : "all from the design system"}`);
if (problems.length) process.exitCode = 1;
