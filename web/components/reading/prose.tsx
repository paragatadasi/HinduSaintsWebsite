import clsx from "clsx";
import type { ReactNode } from "react";
import Markdown, { defaultUrlTransform, type Components } from "react-markdown";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import { PageLink } from "@/components/actions/page-link";
import { TextLink } from "@/components/actions/text-link";
import { Credit } from "@/components/pictures/credit";
import { Medallion } from "@/components/pictures/medallion";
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
  const components = elementsFor({ saints, pictures, level });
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
  const [first, second = ""] = markdown.trim().split(/\n{2,}/);
  const opening = /^[#>]/.test(first) ? second : first;
  return opening.length > 80 && /^[*["“‘(]*\p{Script=Latin}/u.test(opening);
}

/** What each mark in the text becomes. */
function elementsFor({ saints, pictures, level }: Pick<Text, "saints" | "pictures"> & { level: 2 | 3 }): Components {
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
    blockquote: ({ children }) => {
      const long = textOf(children).length > 180;
      return <blockquote className={clsx(long ? "type-lead" : "type-heading", styles.quote, long && styles.long)}>{children}</blockquote>;
    },
    br: () => <span className={styles.line} />,
    // A picture always stands on a line of its own, so its paragraph becomes a figure.
    p: ({ node, children }) => {
      const only = node?.children.length === 1 ? node.children[0] : undefined;
      if (only?.type === "element" && only.tagName === "img") return children;
      return <p className={textOf(children).startsWith("— ") ? styles.who : undefined}>{children}</p>;
    },
    img: ({ src, alt }) => {
      if (typeof src !== "string") return null;
      if (src.startsWith("saint:")) {
        const saint = saints[src.slice(6)];
        return saint ? <Person saint={saint} words={alt || saint.name} /> : null;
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

/** Somebody who enters the story at this point. */
function Person({ saint: { name, href, portrait }, words }: { saint: Text["saints"][string]; words: string }) {
  const content = <><Medallion name={name} portrait={portrait} size="var(--size-thumb)" /><span className="type-name">{words}</span></>;
  return href ? <PageLink href={href} className={styles.person}>{content}</PageLink> : <span className={styles.person}>{content}</span>;
}

const textOf = (node: ReactNode): string =>
  Array.isArray(node) ? node.map(textOf).join("")
  : typeof node === "object" && node && "props" in node ? textOf((node.props as { children?: ReactNode }).children)
  : String(node ?? "");
