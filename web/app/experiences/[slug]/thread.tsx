import { memo, useEffect, useRef } from "react";
import { IconButton } from "@/components/actions/icon-button";
import { PageLink } from "@/components/actions/page-link";
import { Icon } from "@/components/icon";
import { Crop } from "@/components/pictures/crop";
import styles from "./thread.module.css";
import type { Page } from "./walk";

type Props = {
  called: string;
  pages: Page[];
  place: number;
  onStep: (by: 1 | -1) => void;
};

/** The golden thread. Every place hangs on it as a coin, and all of them are always in reach. */
export function Thread({ called, pages, place, onStep }: Props) {
  const row = useRef<HTMLOListElement>(null), last = pages.length - 1;

  // On a phone not all coins fit. The one somebody is at stays in the middle.
  useEffect(() => {
    const coins = row.current!, coin = coins.children[place - 1] as HTMLElement | undefined;
    if (coins.scrollWidth <= coins.clientWidth) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    coins.scrollTo({ left: coin ? coin.offsetLeft - (coins.clientWidth - coin.offsetWidth) / 2 : 0, behavior: calm ? "instant" : "smooth" });
  }, [place]);

  return (
    <nav className={styles.thread} aria-label={called} data-ground="paper">
      <IconButton icon="chevron-left" label="Previous stop" disabled={place === 0} onClick={() => onStep(-1)} />
      <ol ref={row} className={styles.row} data-row>
        {pages.slice(1).map((page, index) => <Coin key={page.slug} page={page} current={index + 1 === place} />)}
      </ol>
      <p className={`type-action quiet ${styles.count}`} aria-hidden="true"><em>{place === last ? "Return" : `${place} / ${last - 1}`}</em></p>
      <IconButton icon="chevron-right" label="Next stop" disabled={place === last} onClick={() => onStep(1)} />
    </nav>
  );
}

/** With each step only two of them change. */
const Coin = memo(function Coin({ page: { slug, number, title, coin }, current }: { page: Page; current: boolean }) {
  return (
    <li>
      <PageLink href={`#${slug}`} className={styles.bead} aria-label={number ? `${number}. ${title}` : title} title={title} aria-current={current ? "step" : undefined}>
        <span className={styles.coin}>{coin ? <Crop of={coin} framing="face" sizes="2.75rem" round decorative /> : <Icon name="lotus" />}</span>
      </PageLink>
    </li>
  );
});
