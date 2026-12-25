import type { Route } from "next";
import type { Picture } from "./schema";

/** Something to enter and walk through. Home shows all of them as one panorama, Experiences as a paper theatre. */
export type Experience = {
  slug: string;
  href: Route;
  title: string;
  /** For the itinerary: a name of two words, and the time of day its picture shows. */
  name: string;
  time: string;
  /** What waits there, in two short sentences. */
  lines: string;
  /** What a touch does: on its wide picture, and below its arch. */
  promise: string;
  invitation: string;
  /** The wide landscape, the round print of the same place, and the picture in the arch. */
  scene: Picture;
  print: Picture;
  arch: Picture;
};

type Entry = Omit<Experience, "href" | "scene" | "print" | "arch"> & Record<"scene" | "print" | "arch", string> & {
  /** Its words are a record of the library, so it is offered only while that is published. */
  pilgrimage?: true;
};

/** In the order of a day. */
export const EXPERIENCES: Entry[] = [
  {
    slug: "ashtavinayak",
    pilgrimage: true,
    title: "Ashtavinayak",
    name: "Eight temples",
    time: "Dawn",
    lines: "Eight temples, eight forms of Ganesha. Follow the pilgrimage through Maharashtra.",
    promise: "Begin the pilgrimage",
    invitation: "Walk to eight temples",
    scene: "/art/scenes/panorama-morgaon.webp",
    print: "/art/scenes/panorama-morgaon.webp",
    arch: "/art/scenes/arch-ashtavinayak.webp"
  },
  {
    slug: "twelve-forests",
    pilgrimage: true,
    title: "The Twelve Forests *of Vraj*",
    name: "Twelve forests",
    time: "Dusk",
    lines: "Walk through the forests where Krishna played, along the banks of the Yamuna.",
    promise: "Begin the pilgrimage",
    invitation: "Follow the Yamuna",
    scene: "/art/scenes/panorama-vraj.webp",
    print: "/art/scenes/panorama-vraj.webp",
    arch: "/art/scenes/arch-twelve-forests.webp"
  },
  {
    slug: "constellation",
    title: "The Constellation *of Saints*",
    name: "Constellation",
    time: "Night",
    lines: "One meeting leads to another. Follow the threads between the lives of the saints.",
    promise: "Explore the constellation",
    invitation: "Follow the connections",
    scene: "/art/scenes/panorama-night-sea.webp",
    print: "/art/scenes/panorama-night-sea.webp",
    arch: "/art/scenes/arch-constellation.webp"
  },
  {
    slug: "lotus-pond",
    title: "The Lotus *Pond*",
    name: "Lotus Pond",
    time: "Moonrise",
    lines: "A moment of reflection among the lotus flowers. Choose a saint to sit beside.",
    promise: "Sit by the water",
    invitation: "Sit by the water",
    scene: "/art/scenes/panorama-river-bank.webp",
    print: "/art/scenes/panorama-river-bank-round.webp",
    arch: "/art/scenes/arch-river.webp"
  }
];
