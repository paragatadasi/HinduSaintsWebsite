import type { Metadata, Viewport } from "next";
import { PageLink } from "@/components/actions/page-link";
import { FeedbackSheet } from "@/components/feedback/feedback-sheet";
import { AnswersHand } from "@/components/frame/answers-hand";
import { CookieNotice } from "@/components/frame/cookies";
import { CountsPages } from "@/components/frame/counts-pages";
import { FollowsHand } from "@/components/frame/follows-hand";
import { KeepsFocus } from "@/components/frame/keeps-focus";
import { OutsideRooms } from "@/components/frame/outside-rooms";
import { SiteFooter } from "@/components/frame/site-footer";
import { SiteHeader } from "@/components/frame/site-header";
import { Inks } from "@/components/pictures/inks";
import { PAPER } from "@/lib/design/grounds";
import { takesFeedback } from "@/lib/feedback/takes";
import { shared } from "@/lib/share";
import { SITE } from "@/lib/site";
import { isPreview } from "@/lib/stage";
import "@/styles/index.css";

export const generateMetadata = async (): Promise<Metadata> => ({
  metadataBase: SITE.address,
  title: { default: SITE.name, template: `%s · ${SITE.name}` },
  description: SITE.description,
  // Every page names its own address, whatever somebody has added to it.
  alternates: { canonical: "./" },
  openGraph: await shared(),
  twitter: { card: "summary_large_image" },
  robots: isPreview ? { index: false, follow: false } : undefined
});

export const viewport: Viewport = { themeColor: PAPER };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // A script in the page may have marked it already (lib/design/mark-page.ts).
    <html lang="en" suppressHydrationWarning>
      <body>
        <PageLink href="#content" className="type-action skip">Skip to the content</PageLink>
        <OutsideRooms><CookieNotice /></OutsideRooms>
        <Inks />
        <OutsideRooms><SiteHeader /></OutsideRooms>
        <main id="content" tabIndex={-1}>{children}</main>
        <OutsideRooms><SiteFooter /></OutsideRooms>
        {takesFeedback && <FeedbackSheet />}
        <KeepsFocus />
        <AnswersHand />
        <FollowsHand />
        <CountsPages />
      </body>
    </html>
  );
}
