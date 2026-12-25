import { Action } from "@/components/actions/action";
import { choices } from "@/lib/design/choices";
import styles from "./site-footer.module.css";

/** Ends every page quietly, with three more ways to go. */
export function SiteFooter() {
  return (
    <footer className={styles.footer} data-ground={choices.frame}>
      <Action href="/encounter">Encounter a saint</Action>
      <Action href="/about">About</Action>
      <Action href="/journal">Journal</Action>
    </footer>
  );
}
