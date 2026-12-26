/**
 * Who was alive in a year, as far as the archive knows. A life with one recorded year says something about that year
 * alone, and a life without any about none.
 */
import type { DateOf } from "@/lib/library/schema";

/** The first and the last year of somebody's life. */
export type Life = { from?: number; to?: number };

export const lifeOf = ({ born, samadhi }: { born?: DateOf; samadhi?: DateOf }): Life => ({ from: born?.year ?? samadhi?.year, to: samadhi?.year ?? born?.year });

export const aliveIn = ({ from, to }: Life, year: number) => from !== undefined && to !== undefined && from <= year && year <= to;

export const nameOfYear = (year: number) => (year < 0 ? `${-year} BCE` : `${year}`);
