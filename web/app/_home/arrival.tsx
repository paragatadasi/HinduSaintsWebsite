import { Lean } from "@/components/type/lean";
import styles from "./arrival.module.css";

/**
 * A small sun rises over the name, once per visit, for somebody who comes straight to Home. Then the paper clears, and
 * they are at the river. The whole page lies behind it, and any key, touch or scroll takes it away.
 *
 * It is hidden, and only its script shows it. The browser runs a script that is part of the page's HTML before it paints
 * anything, and never one that React inserts later. So nobody sees the page first and the sun afterwards, and nobody
 * meets it on the way back to Home from another page. While it is there it marks the page (lib/design/mark-page.ts), and the
 * notice about cookies waits for it (components/frame/cookies.module.css).
 */
export function Arrival() {
  return (
    <div className={styles.arrival} aria-hidden="true" hidden suppressHydrationWarning>
      <span className={styles.sun} />
      <p className={`type-display ${styles.name}`}><Lean>Hindu *saints*</Lean></p>
      <p className={`type-small ${styles.skip}`}><Lean>*Skip intro*</Lean></p>
      <div dangerouslySetInnerHTML={{ __html: `<script>${ARRIVE}</script>` }} />
    </div>
  );
}

/** A finger makes it invisible at once, and takes it away when it is lifted: so it opens nothing behind it. */
const ARRIVE = `(arrival => {
  try {
    if (sessionStorage.arrived) return;
    sessionStorage.arrived = "yes";
  } catch {
    return;
  }
  const ways = ["keydown", "wheel", "touchmove", "scroll", "click"];
  const leave = () => {
    arrival.hidden = true;
    document.documentElement.removeAttribute("data-arrival");
    ways.forEach(way => removeEventListener(way, leave));
  };
  ways.forEach(way => addEventListener(way, leave, { passive: true }));
  arrival.addEventListener("pointerdown", () => arrival.style.opacity = 0);
  arrival.addEventListener("animationend", ({ target }) => target === arrival && leave());
  arrival.hidden = false;
  document.documentElement.setAttribute("data-arrival", "");
})(document.currentScript.closest("[hidden]"))`;
