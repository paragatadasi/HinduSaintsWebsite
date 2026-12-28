import type { Metadata } from "next";
import { Lives } from "@/components/sky/lives";
import { shared } from "@/lib/share";

export const generateMetadata = async (): Promise<Metadata> => ({ title: "Lives intertwined", description: "How the lives of the saints are connected: their teachers, their meetings, their families, and the people who loved them.", openGraph: await shared("lives-intertwined") });

export default function LivesIntertwinedPage() {
  return <Lives title="Lives *intertwined*" />;
}
