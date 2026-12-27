import { Action } from "@/components/actions/action";
import { PageLink } from "@/components/actions/page-link";
import { ContactUs } from "@/components/feedback/ways";
import { takesFeedback } from "@/lib/feedback/takes";
import { SITE } from "@/lib/site";
import { CookieSettings } from "./cookies";
import { Mark } from "./mark";
import styles from "./site-footer.module.css";

/** Every page of the site that is not somebody's own, and the ways to us. */
const WAYS: Array<{ title: string; to: Array<[label: string, href: string]> }> = [
  { title: "Discover", to: [["Saints", "/saints"], ["Traditions", "/traditions"], ["Map", "/map"], ["Experiences", "/experiences"]] },
  { title: "Read", to: [["Stories", "/stories"], ["Journal", "/journal"], ["Search", "/search"]] },
  { title: SITE.name, to: [["About", "/about"], ["Instagram", SITE.instagram], ["Contact us", SITE.contact], ["Encounter a saint", "/encounter"]] }
];

/** Ends every page: who we are, everything there is, and what the law asks for. */
export function SiteFooter() {
  return (
    <footer className={styles.footer} data-ground="paper">
      <div className={styles.top}>
        <div className={styles.name}>
          <PageLink later href="/" className={styles.brand}><Mark className={styles.mark} /><span>Hindu <em>saints</em></span></PageLink>
          <p className="type-body quiet">{SITE.promise}</p>
        </div>
        <nav aria-label="Footer" className={styles.ways}>
          {WAYS.map(({ title, to }) => (
            <section key={title}>
              <h2 className="type-action"><em className="accent">{title}</em></h2>
              <ul>{to.map(([label, href]) => <li key={href}>{href === SITE.contact && takesFeedback ? <ContactUs /> : <Action later href={href}>{label}</Action>}</li>)}</ul>
            </section>
          ))}
        </nav>
      </div>
      <div className={styles.legal}>
        <p className="type-small quiet">© {SITE.year} {SITE.company}. All rights reserved.</p>
        <Action href={SITE.imprint} tone="quiet">Imprint</Action>
        <Action href={SITE.privacy} tone="quiet">Privacy policy</Action>
        <CookieSettings />
      </div>
    </footer>
  );
}
