import clsx from "clsx";
import { Children, isValidElement, type ReactNode } from "react";
import Markdown, { defaultUrlTransform, type Components, type ExtraProps } from "react-markdown";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import { PageLink } from "@/components/actions/page-link";
import { TextLink } from "@/components/actions/text-link";
import { Credit } from "@/components/pictures/credit";
import { Crop } from "@/components/pictures/crop";
import { Morph } from "@/components/pictures/morph";
import { Picture } from "@/components/pictures/picture";
import { anchorOf } from "@/lib/design/anchors";
import { vars } from "@/lib/design/vars";
import type { Text } from "@/lib/library/records";
import { Mark } from "./notes";
import styles from "./prose.module.css";

type Props = {
  /** From the library: Markdown, and the people and pictures it mentions. */
  text: Pick<Text, "markdown"> & Partial<Pick<Text, "saints" | "pictures">>;
  /** Opens the first paragraph with a large letter, if that has room for it. For the beginning of a life or a story. */
  initial?: boolean;
  /** Which level the chapters of this text have on its page. */
  level?: 2 | 3;
  /** A few lines beside a picture are set a little closer than a text people sit down to read. */
  voice?: "reading" | "body";
};

const SAFE = { ...defaultSchema, protocols: { ...defaultSchema.protocols, src: [...(defaultSchema.protocols?.src ?? []), "saint"] } };

/** A long text from Markdown. content/README.md says what can be written, everything else is taken out. */
export function Prose({ text: { markdown, saints = {}, pictures = {} }, initial, level = 2, voice = "reading" }: Props) {
  const components = elementsFor({ markdown, saints, pictures, level });
  return (
    <div className={clsx(`type-${voice}`, styles.prose, initial && hasRoom(markdown) && styles.initial)}>
      <Markdown components={components} remarkPlugins={[remarkGfm]} rehypePlugins={[[rehypeSanitize, SAFE]]} urlTransform={(url) => (url.startsWith("saint:") ? url : defaultUrlTransform(url))}>{markdown}</Markdown>
    </div>
  );
}

/**
 * A large letter needs some lines beside it: "Jai Guru" alone has none. And it has to be one that stands by itself. The
 * letters of Indian scripts hold on to each other.
 */
function hasRoom(markdown: string) {
  const opening = markdown.trim().split(/\n{2,}/).find((block) => !/^(?:[#>]|!\[)/.test(block)) ?? "";
  return opening.length > 80 && /^[*["“‘(]*\p{Script=Latin}/u.test(opening);
}

/** What each mark in the text becomes. */
function elementsFor({ markdown, saints, pictures, level }: Pick<Text, "markdown" | "saints" | "pictures"> & { level: 2 | 3 }): Components {
  const Chapter = `h${level}` as const;
  const Part = `h${level + 1}` as "h3" | "h4";
  const Step = `h${level + 2}` as "h4" | "h5";
  return {
    h1: ({ children }) => <Chapter id={anchorOf(textOf(children))} tabIndex={-1} className="type-chapter">{children}</Chapter>,
    h2: ({ children }) => <Chapter id={anchorOf(textOf(children))} tabIndex={-1} className="type-chapter">{children}</Chapter>,
    h3: ({ children }) => <Part className="type-heading">{children}</Part>,
    h4: ({ children }) => <Step className="type-name">{children}</Step>,
    a: ({ href = "", children }) => (href.startsWith("#note-") ? <Mark note={href.slice(6)} /> : <TextLink href={href}>{children}</TextLink>),
    // A song or half a page is said a little more quietly than a sentence or two.
    blockquote: ({ node, children }) => {
      const long = textOf(children).length > 180, verse = node?.children.some((part) => part.type === "element" && part.children.some((piece) => piece.type === "element" && piece.tagName === "br"));
      return <blockquote data-beside={besideSomebody(markdown, node)} className={clsx(long ? "type-lead" : "type-heading", styles.quote, long && styles.long, verse && styles.verse)}>{children}</blockquote>;
    },
    br: Break,
    // A picture always stands on a line of its own, so its paragraph becomes a figure.
    p: ({ node, children }) => {
      const only = node?.children.length === 1 ? node.children[0] : undefined;
      if (only?.type === "element" && only.tagName === "img") return children;
      return <p className={textOf(children).startsWith("— ") ? styles.who : undefined}>{inLines(children)}</p>;
    },
    img: ({ node, src, alt }) => {
      if (typeof src !== "string") return null;
      if (src.startsWith("saint:")) {
        const saint = saints[src.slice(6)];
        const speaks = /^\s*>/.test(markdown.slice(node?.position?.end.offset));
        return saint ? <Person saint={saint} words={alt || saint.name} soon={speaks ? undefined : besideSomebody(markdown, node)} /> : null;
      }
      const picture = pictures[src];
      return picture ? (
        <figure className={styles.figure} style={vars({ "--own": `${picture.width}px` })}>
          <Picture of={picture} sizes="(width < 720px) 90vw, 41rem" />
          {picture.credit && <figcaption className="type-small quiet"><Credit of={picture} /></figcaption>}
        </figure>
      ) : null;
    }
  };
}

/** The end of a line in a verse, where it stands inside of leaning or strong words. Everywhere else `inLines` has taken it away. */
const Break = () => <span className={styles.line} />;

/** The lines of a verse, each in a box of its own, so that a long one can break in its middle. */
function inLines(children: ReactNode) {
  const lines: ReactNode[][] = [[]];
  for (const child of Children.toArray(children)) {
    if (isValidElement(child) && child.type === Break) lines.push([]);
    else lines.at(-1)!.push(child);
  }
  return lines.length === 1 ? children : lines.map((line, index) => <span key={index} className={styles.line}>{line}</span>);
}

/**
 * Somebody who enters the text at this point: a large portrait that leads to them, and the words run around it. `soon`: the
 * words began beside somebody else, so they run on past both. Otherwise they wait, and whatever somebody said always does.
 */
function Person({ saint: { slug, href, portrait }, words, soon }: { saint: Text["saints"][string]; words: string; soon?: "always" | "wide" }) {
  if (!portrait) return null;
  const face = <span className={styles.face}><Crop of={portrait} framing="text" sizes="(width < 720px) 48vw, 25rem" decorative /></span>;
  const name = <span className={`type-small ${styles.name}`}>{words}</span>;
  const props = { className: styles.person, "data-soon": soon };
  return href
    ? <PageLink href={href} {...props}><Morph of="saint" slug={slug}>{face}</Morph>{name}</PageLink>
    : <span {...props}>{face}{name}</span>;
}

/**
 * Whether what comes now is still beside the last portrait: on every screen, only where there is more room, or on none. About
 * 130 letters go past a portrait on a phone, and 340 on a laptop. A chapter begins below everybody, so nobody is beside it.
 */
function besideSomebody(markdown: string, now: ExtraProps["node"]) {
  const [, after] = /.*\]\(saint:[^)]+\)(.*)$/s.exec(markdown.slice(0, now?.position?.start.offset ?? 0)) ?? [];
  if (after === undefined || /^#/m.test(after)) return undefined;
  // What is read, without where the links lead.
  const { length } = after.replace(/\]\([^)]*\)/g, "").trim();
  return length < 130 ? "always" : length < 340 ? "wide" : undefined;
}

const textOf = (node: ReactNode): string =>
  Array.isArray(node) ? node.map(textOf).join("")
  : typeof node === "object" && node && "props" in node ? textOf((node.props as { children?: ReactNode }).children)
  : String(node ?? "");
