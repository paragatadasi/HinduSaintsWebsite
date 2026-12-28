import type { Metadata } from "next";
import { Doorway } from "@/components/landscape/doorway";
import { neededIn } from "@/components/landscape/needs";
import { Ahead } from "@/components/pictures/ahead";
import { Arch } from "@/components/pictures/arch";
import { Picture } from "@/components/pictures/picture";
import { PageOpening } from "@/components/type/page-opening";
import { hasGuest } from "@/lib/design/landscape";
import { vars } from "@/lib/design/vars";
import { getExperiences } from "@/lib/library";
import { shared } from "@/lib/share";
import { Theatre } from "./theatre";
import styles from "./theatre.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const experiences = await getExperiences();
  return { title: "Experiences", description: `${experiences.map(({ action }) => action).join(". ")}.`, openGraph: await shared("experiences") };
}

/** The paper theatre: every door on one stage, in the order of a day, and nothing else. The two pilgrimages are alive in theirs. */
export default async function ExperiencesPage() {
  const experiences = await getExperiences(), needed = await Promise.all(experiences.map(({ slug }) => neededIn(slug)));
  return (
    <div className={styles.theatre}>
      <PageOpening title="Experiences" />
      <Theatre>
        {experiences.map(({ slug, href, title, action, print, arch = print }, index) => (
          <li key={slug} style={vars({ "--place": index })}>
            <Arch title={title} href={href} action={action}>
              {hasGuest(slug) ? <Doorway to={slug} /> : <span className={styles.print} data-doorway={slug}><Picture of={arch} fill sizes="(width < 720px) 36vw, 20vw" first decorative /></span>}
            </Arch>
          </li>
        ))}
      </Theatre>
      <Ahead files={needed.flat()} />
    </div>
  );
}
