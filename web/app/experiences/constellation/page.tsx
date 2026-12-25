import type { Metadata } from "next";
import { Lives } from "@/components/sky/lives";

export const metadata: Metadata = { title: "The Constellation of Saints", description: "One meeting leads to another. Follow the threads between the lives of the saints." };

export default function ConstellationPage() {
  return <Lives title="The Constellation *of Saints*" world="sea" />;
}
