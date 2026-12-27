"use client";

import type { ReactNode } from "react";
import { Encounter, useFan, type Person } from "@/components/movement/encounter";
import { useDeck } from "@/components/movement/use-deck";

/** The fan of all saints. On Saints the address knows who is in front, here nobody asks. */
export function Greeting({ saints, children }: { saints: Person[]; children: ReactNode }) {
  const fan = useFan(saints);
  return <Encounter fan={fan} deck={useDeck(fan.length)}>{children}</Encounter>;
}
