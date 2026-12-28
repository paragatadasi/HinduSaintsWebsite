"use client";

import type { Line } from "@/lib/library/records";
import { makeStore } from "@/lib/store";

/** The form, while somebody has it open: what the note is about, or nothing in particular. */
export const asked = makeStore<{ about?: Line } | undefined>(undefined);
