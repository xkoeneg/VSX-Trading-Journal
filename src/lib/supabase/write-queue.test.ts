import { describe, expect, it } from "vitest";
import { enqueueWrite, writesIdle } from "@/lib/supabase/write-queue";

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

describe("write queue", () => {
  it("runs writes in the order they were made, even when an earlier one is slower", async () => {
    const order: string[] = [];
    const first = enqueueWrite(async () => {
      await sleep(20);
      order.push("account");
    });
    const second = enqueueWrite(async () => {
      order.push("trade");
    });
    await Promise.all([first, second]);
    expect(order).toEqual(["account", "trade"]);
  });

  it("keeps going after a failed write and reports it to that caller", async () => {
    const order: string[] = [];
    const failing = enqueueWrite(() => Promise.reject(new Error("nope")));
    const after = enqueueWrite(async () => {
      order.push("after");
    });
    await expect(failing).rejects.toThrow("nope");
    await after;
    expect(order).toEqual(["after"]);
  });

  it("is idle only when nothing is pending", async () => {
    const write = enqueueWrite(() => sleep(10));
    expect(writesIdle()).toBe(false);
    await write;
    expect(writesIdle()).toBe(true);
  });
});
