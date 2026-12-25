import type { Metadata } from "next";
import { Action } from "@/components/actions/action";
import { Band } from "@/components/frame/band";
import { EssayPrint } from "@/components/pictures/essay-print";
import { Empty } from "@/components/states/empty";
import { PageOpening } from "@/components/type/page-opening";
import { getEssays } from "@/lib/library";

export const metadata: Metadata = { title: "The Journal", description: "Essays and reflections on the saints, the newest first." };

export default async function JournalPage() {
  const essays = await getEssays();
  if (!essays.length) return (
    <Empty title="Essays *still to be written*" level={1}>
      <p>The saints they will speak of are here already.</p>
      <Action href="/saints" arrow="right" tone="accent">Meet the saints</Action>
    </Empty>
  );
  return (
    <>
      <PageOpening title="The *Journal*" />
      <Band>
        <ul className="row">
          {essays.map(({ slug, href, title, opening = "", picture, text }, index) => (
            <li key={slug}><EssayPrint title={title} href={href} over={`${text.minutes} min read`} opening={opening} picture={picture} name={`reading-${slug}`} first={index < 4} /></li>
          ))}
        </ul>
      </Band>
    </>
  );
}
