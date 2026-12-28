"use client";

import { SaintsMap, type SaintsPlace } from "@/components/map/saints-map";

/** The map of the saints, only to look at. */
export const Pinned = ({ places }: { places: SaintsPlace[] }) => <SaintsMap places={places} onChoose={() => {}} />;
