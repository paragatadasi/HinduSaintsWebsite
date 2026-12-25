import type { Metadata } from "next";
import { Lives } from "@/components/sky/lives";

export const metadata: Metadata = { title: "Lives intertwined", description: "How the lives of the saints are connected: their teachers, their meetings, their families, and the people who loved them." };

export default function LivesIntertwinedPage() {
  return <Lives title="Lives *intertwined*" world="stars" />;
}
