/**
 * Brand + app-wide constants. Change the product name HERE and it updates the
 * sidebar, page titles, meta tags, error pages, etc.
 */
export const siteConfig = {
  name: "VSX Trading Journal",
  shortName: "VSX",
  tagline: "Trading Journal",
  description: "A sleek trading journal to track P&L, discipline and performance.",
  /** Single letter shown inside the logo tile. */
  logoLetter: "V",
  /** localStorage key for the chosen theme. */
  themeStorageKey: "vsx-theme",
  defaultTheme: "dark",
} as const;
