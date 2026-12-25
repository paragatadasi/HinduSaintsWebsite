import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";
import { Icon } from "@/components/icon";
import styles from "./action.module.css";
import { PageLink } from "./page-link";

type Look = {
  children: ReactNode;
  /** An arrow says that the words lead somewhere in particular: on, back, or further down the page. */
  arrow?: "right" | "left" | "down";
  /** plain in a row of others, accent to stand out, quiet for what can wait. */
  tone?: "plain" | "accent" | "quiet";
  /** A line below the words, where nothing else around them says that they can be touched. */
  line?: boolean;
};

type LinkProps = Look & { href: string } & Pick<ComponentProps<typeof PageLink>, "replace" | "scroll" | "transitionTypes">;
type ButtonProps = Look & { href?: undefined } & Omit<ComponentProps<"button">, keyof Look>;

/** Words that do something: a link with `href`, a button without. */
export function Action({ children, arrow, tone = "plain", line, ...props }: LinkProps | ButtonProps) {
  const className = clsx("type-action", styles.action, styles[tone], line && styles.line);
  const content = (
    <>
      {arrow === "left" && <Icon name="arrow-left" />}
      <span className={styles.words}>{children}</span>
      {arrow === "right" && <Icon name="arrow-right" />}
      {arrow === "down" && <Icon name="arrow-down" />}
    </>
  );
  if (props.href === undefined) return <button type="button" {...props} className={className}>{content}</button>;
  const { href, ...rest } = props;
  // Other websites open beside this one, so nobody loses their place, and the drawing says so beforehand.
  if (/^https?:/.test(href)) return <a href={href} target="_blank" rel="noreferrer" className={className}>{content}<Icon name="arrow-out" /><span className="unseen"> (opens in a new tab)</span></a>;
  return <PageLink href={href} {...rest} className={className}>{content}</PageLink>;
}
