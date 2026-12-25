import type { Metadata, Viewport } from "next";
import { SiteFooter } from "@/components/frame/site-footer";
import { SiteHeader } from "@/components/frame/site-header";
import { Inks } from "@/components/pictures/inks";
import { PAPER } from "@/lib/design/grounds";
import { SITE } from "@/lib/site";
import { isPreview } from "@/lib/stage";
import "@/styles/index.css";

export const metadata: Metadata = {
  metadataBase: SITE.address,
  title: { default: SITE.name, template: `%s · ${SITE.name}` },
  description: SITE.description,
  // Every page names its own address, whatever somebody has added to it.
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: SITE.name },
  twitter: { card: "summary_large_image" },
  robots: isPreview ? { index: false, follow: false } : undefined
};

export const viewport: Viewport = { themeColor: PAPER };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <a href="#content" className="type-action skip">Skip to the content</a>
        <Inks />
        <SiteHeader />
        <main id="content" tabIndex={-1}>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
