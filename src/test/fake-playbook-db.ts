import { vi } from "vitest";
import { DEFAULT_SETTINGS } from "@/lib/supabase/playbook-mappers";
import type {
  PlaybookItem,
  PlaybookPillar,
  PlaybookSettings,
  PlaybookStrategy,
} from "@/types/playbook";

/**
 * A tiny in-memory stand-in for the playbook tables, so tests run without a network. After every
 * save the hooks re-read the database: this fake answers like the real one would (and deletes a
 * pillar's rules together with the pillar, like the foreign key does).
 */
export const playbookDb: {
  pillars: PlaybookPillar[];
  items: PlaybookItem[];
  strategies: PlaybookStrategy[];
  settings: PlaybookSettings;
} = { pillars: [], items: [], strategies: [], settings: DEFAULT_SETTINGS };

const swap = <T extends { id: string }>(list: T[], changed: T[]) =>
  list.map((entry) => changed.find((c) => c.id === entry.id) ?? entry);

/** Replacement for `@/lib/supabase/playbook-queries`: use inside `vi.mock`. */
export const playbookQueriesMock = {
  fetchPlaybookPillars: vi.fn(() => Promise.resolve([...playbookDb.pillars])),
  fetchPlaybookItems: vi.fn(() => Promise.resolve([...playbookDb.items])),
  fetchPlaybookSettings: vi.fn(() => Promise.resolve(playbookDb.settings)),
  insertPlaybookPillars: vi.fn((pillars: PlaybookPillar[]) => {
    playbookDb.pillars.push(...pillars);
    return Promise.resolve();
  }),
  upsertPlaybookPillars: vi.fn((pillars: PlaybookPillar[]) => {
    playbookDb.pillars = swap(playbookDb.pillars, pillars);
    return Promise.resolve();
  }),
  deletePlaybookPillar: vi.fn((id: string) => {
    playbookDb.pillars = playbookDb.pillars.filter((p) => p.id !== id);
    playbookDb.items = playbookDb.items.filter((i) => i.pillarId !== id);
    return Promise.resolve();
  }),
  insertPlaybookItems: vi.fn((items: PlaybookItem[]) => {
    playbookDb.items.push(...items);
    return Promise.resolve();
  }),
  upsertPlaybookItems: vi.fn((items: PlaybookItem[]) => {
    playbookDb.items = swap(playbookDb.items, items);
    return Promise.resolve();
  }),
  deletePlaybookItem: vi.fn((id: string) => {
    playbookDb.items = playbookDb.items.filter((i) => i.id !== id);
    return Promise.resolve();
  }),
  savePlaybookSettings: vi.fn((change: Partial<PlaybookSettings>) => {
    playbookDb.settings = { ...playbookDb.settings, ...change };
    return Promise.resolve();
  }),
  fetchPlaybookStrategies: vi.fn(() => Promise.resolve([...playbookDb.strategies])),
  insertPlaybookStrategy: vi.fn((strategy: PlaybookStrategy) => {
    playbookDb.strategies.push(strategy);
    return Promise.resolve();
  }),
  upsertPlaybookStrategies: vi.fn((strategies: PlaybookStrategy[]) => {
    playbookDb.strategies = swap(playbookDb.strategies, strategies);
    return Promise.resolve();
  }),
  deletePlaybookStrategy: vi.fn((id: string) => {
    playbookDb.strategies = playbookDb.strategies.filter((s) => s.id !== id);
    return Promise.resolve();
  }),
};
