import clsx from "clsx";
import type { ComponentProps } from "react";
import { Icon, type IconName } from "@/components/icon";
import styles from "./page-tools.module.css";
import { Tip } from "./tip";

type Look = {
  icon: IconName;
  /** What it does, in full. It is read aloud, and stands below a drawing that is alone. */
  name: string;
  /** The same in one or two words, beside the drawing. */
  word: string;
  bare?: boolean;
};

type LinkProps = Look & { /** On another website. */ href: string };
type ButtonProps = Look & { href?: undefined } & Omit<ComponentProps<"button">, "children" | "aria-label">;

/** One of the tools of a page: a button, or with `href` a link. <PageTools> puts them together. */
export function Tool({ icon, name, word, bare, ...props }: LinkProps | ButtonProps) {
  const content = <><Icon name={icon} />{bare ? <Tip>{name}</Tip> : <span className={styles.word}>{word}</span>}</>;
  if (props.href !== undefined) return <a href={props.href} target="_blank" rel="noreferrer" className={styles.tool} aria-label={`${name}, opens in a new tab`}>{content}</a>;
  const { className, ...rest } = props;
  return <button type="button" {...rest} className={clsx(styles.tool, className)} aria-label={name}>{content}</button>;
}
