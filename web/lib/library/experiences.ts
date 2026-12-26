import type { Route } from "next";
import type { HOURS } from "@/lib/design/landscape";
import type { Picture } from "./schema";

/** Something to enter and walk through. Home shows them as four hours of one day, Experiences as a paper theatre. */
export type Experience = {
  /** It is also the name of its scene in the painted day (lib/design/landscape.ts). */
  slug: (typeof HOURS)[number];
  href: Route;
  title: string;
  /** For the way above the panorama: a name of two words, and the time of day. */
  name: string;
  time: string;
  /** What waits there, in two short sentences. */
  lines: string;
  /** What a touch does. */
  action: string;
  /** The same place as a print. */
  print: Picture;
  /** What stands in its arch on Experiences, if that is not its own first scene. */
  arch?: Picture;
};

type Entry = Omit<Experience, "href" | "print" | "arch"> & {
  print: string;
  arch?: string;
  /** Its words are a record of the library, so it is offered only while that is published. */
  pilgrimage?: true;
};

/** In the order of a day. */
export const EXPERIENCES: Entry[] = [
  {
    slug: "ashtavinayak",
    pilgrimage: true,
    title: "The Ashtavinayak *Yatra*",
    name: "Eight temples",
    time: "Dawn",
    lines: "Eight temples, eight forms of Ganesha. Follow the pilgrimage through Maharashtra.",
    action: "Walk to eight temples",
    print: "/art/prints/morgaon-2.webp"
  },
  {
    slug: "lotus-pond",
    title: "The Lotus *Pond*",
    name: "Lotus pond",
    time: "Day",
    lines: "Every lotus is a saint. Choose one, and sit beside them for a while.",
    action: "Sit by the water",
    print: "/art/land/day-print.webp",
    arch: "/art/land/day-print.webp"
  },
  {
    slug: "twelve-forests",
    pilgrimage: true,
    title: "The Twelve Forests *of Vraj*",
    name: "Twelve forests",
    time: "Dusk",
    lines: "Walk through the forests where Krishna played, along the banks of the Yamuna.",
    action: "Follow the Yamuna",
    print: "/art/prints/vraj-2.webp"
  },
  {
    slug: "constellation",
    title: "The Constellation *of Saints*",
    name: "Constellation",
    time: "Night",
    lines: "One meeting leads to another. Follow the threads between the lives of the saints.",
    action: "Follow the connections",
    print: "/art/prints/night-2.webp",
    arch: "/art/scenes/arch-constellation-2.webp"
  }
];
