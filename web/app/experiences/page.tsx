import type { Metadata } from "next";
import { Arch } from "@/components/pictures/arch";
import { PageOpening } from "@/components/type/page-opening";
import { vars } from "@/lib/design/vars";
import { getExperiences } from "@/lib/library";
import styles from "./theatre.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const experiences = await getExperiences();
  return { title: "Experiences", description: `${experiences.map(({ invitation }) => invitation).join(". ")}.` };
}

/** The paper theatre: every door on one stage, and nothing else. */
export default async function ExperiencesPage() {
  const experiences = await getExperiences();
  return (
    <>
      <PageOpening title="Experiences" />
      <ul className={`page ${styles.stage}`}>
        {experiences.map(({ slug, href, title, invitation, arch }, index) => (
          <li key={slug} style={vars({ "--place": index })}><Arch title={title} href={href} picture={arch} action={invitation} sizes="(width < 720px) 45vw, 20rem" /></li>
        ))}
      </ul>
    </>
  );
}
