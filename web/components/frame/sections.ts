import type { Route } from "next";

/** The five ways in. `holds` are the first parts of all addresses that belong to one, so the header can say where we are. */
export const SECTIONS: Array<{ label: string; href: Route; holds: string[] }> = [
  { label: "Stories", href: "/stories", holds: ["stories", "collections", "journal"] },
  { label: "Saints", href: "/saints", holds: ["saints", "timeline", "lives-intertwined"] },
  { label: "Traditions", href: "/traditions", holds: ["traditions"] },
  { label: "Maps", href: "/map", holds: ["map", "places"] },
  { label: "Experiences", href: "/experiences", holds: ["experiences", "sit"] }
];

/** First parts of addresses that are a room of their own, without the header and the footer of the site. */
export const ROOMS = ["sit"];
