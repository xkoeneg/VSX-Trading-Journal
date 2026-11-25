import { queryOptions } from "@tanstack/react-query";
import type { PublicHoliday, SessionCountry } from "@/types/notices";

const DAY = 24 * 60 * 60_000;

/** Public holidays of one country for one year (Nager.Date, free, no key). */
export async function fetchPublicHolidays(
  year: number,
  country: SessionCountry,
): Promise<PublicHoliday[]> {
  const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${country}`);
  if (!res.ok) throw new Error(`Holidays ${country} ${year}: ${res.status}`);
  const rows: unknown = await res.json();
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r: Record<string, unknown>) =>
    typeof r["date"] === "string"
      ? [
          {
            date: r["date"],
            localName: typeof r["localName"] === "string" ? r["localName"] : "",
            name: typeof r["name"] === "string" ? r["name"] : "",
          },
        ]
      : [],
  );
}

/** Holidays don't change within a year, so they are kept for a day and fetched once per session. */
export const holidaysQuery = (year: number, country: SessionCountry) =>
  queryOptions({
    queryKey: ["public-holidays", year, country] as const,
    queryFn: () => fetchPublicHolidays(year, country),
    staleTime: DAY,
    gcTime: 7 * DAY,
    retry: 1,
    refetchOnWindowFocus: false,
  });
