import { Picture } from "@/components/pictures/picture";
import { getArt } from "@/lib/library";
import styles from "./arrival.module.css";

/**
 * Two painted doors open onto the river, once per visit, for somebody who comes straight to Home. The whole page lies
 * behind them, and any key, touch or scroll takes them away.
 *
 * They are hidden, and only their script shows them. The browser runs a script that is part of the page's HTML before
 * it paints anything, and never one that React inserts later. So nobody sees the page first and the doors afterwards,
 * and nobody meets them on the way back to Home from another page.
 */
export async function Arrival() {
  const doors = await getArt("/art/scenes/doors.webp");
  const painting = <div className={styles.painting}><Picture of={doors} fill sizes="(width < 720px) 60vw, 75vw" decorative /></div>;
  return (
    <div className={styles.arrival} aria-hidden="true" hidden suppressHydrationWarning>
      <div className={styles.doorway}>
        <div className={styles.door} data-ground="night">{painting}</div>
        <div className={styles.door} data-ground="night">{painting}</div>
      </div>
      <div dangerouslySetInnerHTML={{ __html: `<script>${ARRIVE}</script>` }} />
    </div>
  );
}

/** A finger makes them invisible at once, and takes them away when it is lifted: so it opens nothing behind them. */
const ARRIVE = `(doors => {
  try {
    if (sessionStorage.arrived) return;
    sessionStorage.arrived = "yes";
  } catch {
    return;
  }
  const ways = ["keydown", "wheel", "touchmove", "scroll", "click"];
  const leave = () => {
    doors.hidden = true;
    ways.forEach(way => removeEventListener(way, leave));
  };
  ways.forEach(way => addEventListener(way, leave, { passive: true }));
  doors.addEventListener("pointerdown", () => doors.style.opacity = 0);
  doors.addEventListener("animationend", leave);
  doors.addEventListener("load", () => doors.dataset.painted = "", true);
  doors.hidden = false;
})(document.currentScript.closest("[hidden]"))`;
