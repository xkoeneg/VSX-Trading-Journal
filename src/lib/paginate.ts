/** Number of pages for `total` items (at least 1, so an empty list still has "page 1"). */
export const pageCount = (total: number, size: number) => Math.max(1, Math.ceil(total / size));

/** The items of a 1-based `page`. Out-of-range pages are clamped to the nearest real page. */
export function pageSlice<T>(items: T[], page: number, size: number): T[] {
  const current = Math.min(Math.max(1, page), pageCount(items.length, size));
  return items.slice((current - 1) * size, current * size);
}
