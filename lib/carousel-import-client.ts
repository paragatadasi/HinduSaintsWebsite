export const carouselImportLimit = 2 * 1024 * 1024;

export function comparableJson(value: unknown): string {
  const sort = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(sort);
    if (value && typeof value === "object") return Object.fromEntries(
      Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => [key, sort(value)])
    );
    return value;
  };
  return JSON.stringify(sort(value));
}
