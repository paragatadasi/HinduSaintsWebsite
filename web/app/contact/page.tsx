import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageOpening } from "@/components/type/page-opening";
import { WELCOME } from "@/lib/feedback/note";
import { takesFeedback } from "@/lib/feedback/takes";
import { Writing } from "./writing";

export const metadata: Metadata = { title: "Contact", description: "Send feedback, corrections, and source notes to the Hindu Saints Archive." };

/** The form on a page of its own, for old links and new tabs. Everywhere else it opens beside the page somebody is on. */
export default function ContactPage() {
  if (!takesFeedback) notFound();
  return <Writing><PageOpening title="Send *feedback*" lead={WELCOME} /></Writing>;
}
