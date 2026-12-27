"use client";

import { makeStore } from "@/lib/store";

/** The field of the search page, while that page is open. The sign in the header then leads there, so nobody has two fields to write in. */
export const largeField = makeStore<HTMLInputElement | undefined>(undefined);
