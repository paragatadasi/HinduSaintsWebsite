import type { ReactNode } from "react";
import { SectionHead } from "@/components/type/section-head";
import { Band } from "./band";
import styles from "./part.module.css";

/** What a ribbon opens: the name of the part in the middle of the page, and below it whatever the part holds. */
export const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <Band>
    <div className={styles.part}>
      <SectionHead title={title} />
      {children}
    </div>
  </Band>
);
