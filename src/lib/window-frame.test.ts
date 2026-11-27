import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";

/** The script the Windows app adds to every page of the journal window (src-tauri). */
const SCRIPT = readFileSync(
  new URL("../../src-tauri/src/window_frame.js", import.meta.url),
  "utf8",
);

type Setup = { url?: string; maximized?: boolean; bridge?: boolean };

async function open({ url = "http://localhost/", maximized = false, bridge = true }: Setup = {}) {
  const dom = new JSDOM(
    `<body><header id="top"><span id="space">x</span><button id="btn">New</button></header>` +
      `<main id="main" style="height:2000px"><div id="content">c</div></main></body>`,
    { url, runScripts: "outside-only" },
  );
  const calls: string[] = [];
  if (bridge) {
    Object.assign(dom.window, {
      __TAURI_INTERNALS__: {
        invoke: (command: string) => {
          calls.push(command);
          return Promise.resolve(command === "window_is_maximized" ? maximized : undefined);
        },
      },
    });
  }
  dom.window.eval(SCRIPT);
  // The script waits for the page to be ready, as it does in the app.
  if (dom.window.document.readyState === "loading") {
    await new Promise((resolve) =>
      dom.window.document.addEventListener("DOMContentLoaded", resolve, { once: true }),
    );
  }
  const press = (selector: string, init: { clientY: number; detail?: number; button?: number }) => {
    const target = dom.window.document.querySelector(selector);
    if (!target) throw new Error(`no ${selector}`);
    target.dispatchEvent(
      new dom.window.MouseEvent("mousedown", { bubbles: true, detail: 1, button: 0, ...init }),
    );
  };
  const buttons = () => {
    const host = dom.window.document.getElementById("vsx-window-controls");
    return Array.from(host?.shadowRoot?.querySelectorAll("button") ?? []);
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  return { dom, calls, press, buttons, settle };
}

describe("window frame (the journal window's own title area)", () => {
  it("adds minimize, maximize and close buttons and marks the page as the app", async () => {
    const { dom, buttons } = await open();
    expect(buttons().map((b) => b.getAttribute("aria-label"))).toEqual([
      "Minimize",
      "Maximize",
      "Close",
    ]);
    expect(dom.window.document.documentElement.hasAttribute("data-vsx-app")).toBe(true);
  });

  it("moves the window when the empty top of the page is pressed", async () => {
    const { calls, press } = await open();
    calls.length = 0;
    press("#space", { clientY: 10 });
    expect(calls).toEqual(["window_drag"]);
  });

  it("maximizes or restores on a double press", async () => {
    const { calls, press } = await open();
    calls.length = 0;
    press("#space", { clientY: 10, detail: 2 });
    expect(calls).toEqual(["window_toggle_maximize"]);
  });

  it("keeps its hands off buttons, the right mouse button, and the page below the top", async () => {
    const { calls, press } = await open();
    calls.length = 0;
    press("#btn", { clientY: 10 });
    press("#space", { clientY: 10, button: 2 });
    press("#content", { clientY: 300 });
    expect(calls).toEqual([]);
  });

  it("moves the window from anywhere on the top bar (it is taller than the top strip)", async () => {
    const { calls, press } = await open();
    calls.length = 0;
    press("#space", { clientY: 60 });
    expect(calls).toEqual(["window_drag"]);
  });

  it("leaves a dialog's backdrop alone", async () => {
    const { dom, calls, press } = await open();
    dom.window.document.body.setAttribute("data-scroll-locked", "1");
    calls.length = 0;
    press("#space", { clientY: 10 });
    expect(calls).toEqual([]);
  });

  it("runs the window commands from its buttons", async () => {
    const { calls, buttons, settle } = await open();
    calls.length = 0;
    for (const button of buttons()) button.click();
    await settle();
    expect(calls.filter((c) => c !== "window_is_maximized")).toEqual([
      "window_minimize",
      "window_toggle_maximize",
      "window_close",
    ]);
  });

  it("shows the restore icon while the window is maximized", async () => {
    const { dom, settle } = await open({ maximized: true });
    await settle();
    const bar = dom.window.document.getElementById("vsx-window-controls")?.shadowRoot;
    expect(bar?.querySelector(".bar")?.classList.contains("maximized")).toBe(true);
  });

  it("does nothing on the small chart window", async () => {
    const { dom, buttons, calls } = await open({ url: "http://localhost/tray?trade=1" });
    expect(buttons()).toEqual([]);
    expect(dom.window.document.documentElement.hasAttribute("data-vsx-app")).toBe(false);
    expect(calls).toEqual([]);
  });

  it("does not break when the app's bridge is missing", async () => {
    const { press, buttons, settle } = await open({ bridge: false });
    press("#space", { clientY: 10 });
    for (const button of buttons()) button.click();
    await settle();
    expect(buttons()).toHaveLength(3);
  });
});
