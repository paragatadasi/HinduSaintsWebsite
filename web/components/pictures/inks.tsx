import { GROUNDS, inkMatrix, toneMatrix } from "@/lib/design/grounds";

/**
 * The inks portraits are printed in (lib/design/grounds.ts). The root layout puts them on every page once, and
 * <Crop print> refers to them.
 */
export function Inks() {
  return (
    <svg className="unseen" aria-hidden="true" colorInterpolationFilters="sRGB">
      {GROUNDS.map((ground) => (
        <g key={ground}>
          <filter id={`ink-${ground}`}><feColorMatrix values={inkMatrix(ground)} /></filter>
          <filter id={`tone-${ground}`}><feColorMatrix values={toneMatrix(ground)} /></filter>
        </g>
      ))}
    </svg>
  );
}
