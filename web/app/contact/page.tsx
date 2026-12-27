import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageOpening } from "@/components/type/page-opening";
import { INVITATIONS } from "@/lib/feedback/note";
import { takesFeedback } from "@/lib/feedback/takes";
import { Writing } from "./writing";

export const metadata: Metadata = { title: "Contact us", description: INVITATIONS.anything };

/** The form on a page of its own, for old links and new tabs. Everywhere else it opens beside the page somebody is on. */
export default function ContactPage() {
  if (!takesFeedback) notFound();
  return <Writing><PageOpening title="Contact *us*" lead={INVITATIONS.anything} /></Writing>;
}
