import { Action } from "@/components/actions/action";
import { choices } from "@/lib/design/choices";
import { SITE } from "@/lib/site";
import styles from "./site-footer.module.css";

/** Ends every page quietly, with three more ways to go and what the law asks for. */
export function SiteFooter() {
  return (
    <footer className={styles.footer} data-ground={choices.frame}>
      <div className={styles.ways}>
        <Action href="/encounter">Encounter a saint</Action>
        <Action href="/about">About</Action>
        <Action href="/journal">Journal</Action>
      </div>
      <div className={styles.legal}>
        <p className="type-action quiet">© {SITE.company}</p>
        <Action href={SITE.imprint} tone="quiet">Imprint</Action>
        <Action href={SITE.privacy} tone="quiet">Privacy policy</Action>
      </div>
    </footer>
  );
}
