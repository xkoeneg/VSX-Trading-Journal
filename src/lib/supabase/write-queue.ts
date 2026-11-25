let tail: Promise<unknown> = Promise.resolve();
let pending = 0;

/**
 * Runs database writes one after another, in the order they were made. The screen updates first
 * (optimistically), so e.g. "add account" then "log a trade on it" must not reach the database
 * the other way round.
 */
export function enqueueWrite(task: () => Promise<void>): Promise<void> {
  pending += 1;
  const run = tail.then(task, task);
  tail = run.then(
    () => undefined,
    () => undefined,
  );
  return run.finally(() => {
    pending -= 1;
  });
}

/** True when no write is waiting or running (safe moment to re-read from the database). */
export const writesIdle = () => pending === 0;
