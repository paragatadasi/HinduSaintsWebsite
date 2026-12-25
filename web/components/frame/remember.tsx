"use client";

import { useEffect } from "react";
import { meet, visit } from "@/lib/journey";

type Props = { saint: string; reading?: undefined } | { saint?: undefined; reading: string };

/**
 * Remembers whom somebody met or what they opened, for as long as their visit lasts. My Journey shows it, and the sun
 * leads to somebody they have not met. It belongs on every page of a saint (`saint`: the slug) and of a text (`reading`:
 * the address).
 */
export function Remember({ saint, reading }: Props) {
  useEffect(() => {
    if (saint) meet(saint);
    if (reading) visit(reading);
  }, [saint, reading]);
  return null;
}
