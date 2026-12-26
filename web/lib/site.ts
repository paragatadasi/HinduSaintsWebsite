/** What the site is called and where it lives. */
export const SITE = {
  name: "Hindu saints",
  address: new URL("https://hindusaints.org"),
  description: "Meet the saints of India: their lives, the places and traditions that hold them, and the stories people still tell about them.",
  /** The sentence beside our name at the end of every page. */
  promise: "Honoring saints from the Hindu tradition and beyond.",
  instagram: "https://www.instagram.com/hindu_saints/",
  /** Where letters arrive. The form writes to the team's own desk there, which this site does not have yet. */
  contact: "https://hindusaints.org/contact",
  /** Who answers for the site, with the same imprint and privacy policy as hindusaints.org had before. */
  company: "Bhakti Marga Yoga gGmbH",
  imprint: "https://back.bhaktimarga.org/wp-content/uploads/2024/07/Bhakti-Marga-Yoga-gGmbH-impressum.pdf",
  privacy: "https://bhaktimarga.org/privacy",
  /** The year this build was made (next.config.ts). A page that is built once cannot ask the clock. */
  year: process.env.SITE_YEAR
};
