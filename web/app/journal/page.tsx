import type { Metadata } from "next";
import { Action } from "@/components/actions/action";
import { Band } from "@/components/frame/band";
import { Morph } from "@/components/pictures/morph";
import { Poster } from "@/components/pictures/poster";
import { Empty } from "@/components/states/empty";
import { PageOpening } from "@/components/type/page-opening";
import { getEssays } from "@/lib/library";
import { shared } from "@/lib/share";

export const generateMetadata = async (): Promise<Metadata> => ({ title: "The Journal", description: "Essays and reflections on the saints, the newest first.", openGraph: await shared("journal") });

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
        <ul className="wall-posters">
          {essays.map((essay, index) => (
            <li key={essay.slug}><Morph of="reading" slug={essay.slug}><Poster reading={essay} first={index < 4} /></Morph></li>
          ))}
        </ul>
      </Band>
    </>
  );
}
