/** One thing that moved the balance (a closed trade or a "deduct" payout). */
export interface BalanceEvent {
  time: number;
  delta: number;
  /** Tie-break for equal times: trades (0) come before a payout (1). */
  order: number;
}

export interface FloorStep {
  time: number;
  /** Balance right after this event. */
  balance: number;
  /** The liquidation floor in effect when it happened (null = no limit). */
  floor: number | null;
}

/**
 * The liquidation floor for a given highest end-of-day balance (`peak`).
 * Fixed account: always `level`. Trailing account: `level` rises with the peak (always the same
 * distance below it) and stops at the starting balance, where it stays however high the balance goes.
 * Example: 50k account, level 48k → peak 50.5k gives 48.5k, peak 52k or more gives 50k.
 */
export function floorFor(level: number, startingBalance: number, trailing: boolean, peak: number) {
  if (!trailing) return level;
  return Math.min(startingBalance, Math.max(level, peak - (startingBalance - level)));
}

/**
 * Walks a cycle's events in time order and returns the balance + floor at every step, plus the floor
 * right now. A trading day's closing balance only moves the floor from the NEXT trading day on, so
 * `beforeDay` is today's trading day: days before it are finished and count towards the peak.
 */
export function walkFloor(
  events: BalanceEvent[],
  o: {
    startingBalance: number;
    level: number | null;
    trailing: boolean;
    dayOf: (time: number) => number;
    beforeDay: number;
  },
): { steps: FloorStep[]; floor: number | null } {
  const floorAt = (peak: number) =>
    o.level === null ? null : floorFor(o.level, o.startingBalance, o.trailing, peak);
  const sorted = [...events].sort((a, b) => a.time - b.time || a.order - b.order);

  let balance = o.startingBalance;
  let peak = o.startingBalance; // highest closing balance of the finished days so far
  let day: number | null = null;
  const steps: FloorStep[] = [];
  for (const e of sorted) {
    const d = o.dayOf(e.time);
    if (day !== null && d !== day) peak = Math.max(peak, balance);
    day = d;
    steps.push({ time: e.time, balance: (balance += e.delta), floor: floorAt(peak) });
  }
  if (day !== null && day < o.beforeDay) peak = Math.max(peak, balance);
  return { steps, floor: floorAt(peak) };
}
