import type { Metadata } from "next";
import { Lives } from "@/components/sky/lives";
import { shared } from "@/lib/share";

export const generateMetadata = async (): Promise<Metadata> => ({ title: "The Constellation of Saints", description: "One meeting leads to another. Follow the threads between the lives of the saints.", openGraph: await shared("constellation") });

export default function ConstellationPage() {
  return <Lives title="The Constellation *of Saints*" />;
}
