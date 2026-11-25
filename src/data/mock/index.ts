/**
 * Mock data barrel. Components import static data from "@/data/mock".
 * Accounts and trades are NOT mocked: they come from `useAccounts()` / `useTrades()` and start empty.
 * When Supabase is connected, replace these exports with real queries.
 */
export { profile } from "./profile";
export { economicEvents } from "./economic-events";
