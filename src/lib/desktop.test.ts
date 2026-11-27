// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { desktopInvoke, inTauri } from "@/lib/desktop";

type Flags = { isTauri?: boolean; __TAURI_INTERNALS__?: unknown };

afterEach(() => {
  delete (window as Flags).isTauri;
  delete (window as Flags).__TAURI_INTERNALS__;
});

describe("inTauri", () => {
  it("is false in a normal browser", () => {
    expect(inTauri()).toBe(false);
  });

  it("is true when the app marks the window as Tauri", () => {
    (window as Flags).isTauri = true;
    expect(inTauri()).toBe(true);
  });

  it("is true when the app's bridge is there", () => {
    (window as Flags).__TAURI_INTERNALS__ = {};
    expect(inTauri()).toBe(true);
  });
});

describe("desktopInvoke", () => {
  it("rejects in a normal browser", async () => {
    await expect(desktopInvoke("open_tray")).rejects.toThrow("Windows app");
  });

  it("passes the command and its arguments to the app", async () => {
    const calls: unknown[][] = [];
    (window as Flags).__TAURI_INTERNALS__ = {
      invoke: (...args: unknown[]) => {
        calls.push(args);
        return Promise.resolve(true);
      },
    };
    await expect(desktopInvoke<boolean>("window_is_pinned", { a: 1 })).resolves.toBe(true);
    expect(calls).toEqual([["window_is_pinned", { a: 1 }]]);
  });
});
