// The journal window has no Windows title bar (see tauri.conf.json), so the page gets its own:
//   * the top 40 px of the window (and the top bar) move it when pressed; a double press maximizes;
//   * three small icon buttons (minimize, maximize / restore, close) sit at the right end of the
//     top bar's row, after a thin divider, in the same style as the bar's own icon buttons.
// It is added to every page the window shows (the login screen too), outside the website's own
// React tree (in a shadow root) so the site's styles and its hydration never touch it.
// The small chart window (/tray) has its own strip, so it is left alone.
(function () {
  "use strict";
  if (window.top !== window.self || window.__vsxWindowFrame) return;
  if (location.pathname === "/tray") return;
  window.__vsxWindowFrame = true;

  var ZONE = 40;
  var INTERACTIVE =
    "button, a, input, textarea, select, label, summary, [role='button'], [role='combobox']," +
    "[role='menuitem'], [role='tab'], [role='switch'], [contenteditable='true'], [data-no-window-drag]";

  function call(command) {
    var bridge = window.__TAURI_INTERNALS__;
    if (!bridge || typeof bridge.invoke !== "function") return Promise.reject(new Error("no bridge"));
    return Promise.resolve(bridge.invoke(command));
  }

  var host = null;

  // Press and drag the top of the window to move it; double press to maximize / restore.
  document.addEventListener(
    "mousedown",
    function (event) {
      if (event.button !== 0 || !(event.target instanceof Element) || event.target === host) return;
      var target = event.target;
      if (target.closest(INTERACTIVE)) return;
      // A dialog is open (it locks the page's scroll): its backdrop must keep its own clicks.
      if (document.body && document.body.hasAttribute("data-scroll-locked")) return;
      if (event.clientY > ZONE && !target.closest("header")) return;
      call(event.detail === 2 ? "window_toggle_maximize" : "window_drag").catch(function () {});
    },
    true,
  );

  var ICONS = {
    window_minimize: '<svg viewBox="0 0 16 16"><path d="M3.5 8.5h9" /></svg>',
    window_toggle_maximize:
      '<svg class="max" viewBox="0 0 16 16"><rect x="3.5" y="3.5" width="9" height="9" rx="1.8" /></svg>' +
      '<svg class="restore" viewBox="0 0 16 16"><rect x="3" y="5.5" width="7.5" height="7.5" rx="1.6" />' +
      '<path d="M5.8 5.5v-.9A1.6 1.6 0 0 1 7.4 3h4.1A1.6 1.6 0 0 1 13 4.6v4.1a1.6 1.6 0 0 1-1.6 1.6h-.9" /></svg>',
    window_close: '<svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" /></svg>',
  };
  var LABELS = {
    window_minimize: "Minimize",
    window_toggle_maximize: "Maximize",
    window_close: "Close",
  };

  // Same look as the top bar's icon buttons (theme tokens, so it follows dark / light). The bar is
  // 64 px tall (h-16) and its buttons 32 px: top 16 px puts these on the same line as them.
  var STYLE =
    ":host{all:initial}" +
    ".bar{display:flex;align-items:center;height:32px;gap:2px;font-family:system-ui,sans-serif}" +
    ".sep{width:1px;height:18px;margin:0 6px 0 4px;background:var(--border,rgba(255,255,255,.1))}" +
    "button{all:unset;box-sizing:border-box;display:grid;place-items:center;width:32px;height:32px;" +
    "border-radius:calc(var(--radius,0.875rem) - 2px);cursor:default;" +
    "color:var(--muted-foreground,#9ca3af);transition:background-color .15s,color .15s}" +
    "button:hover{background:color-mix(in oklab,var(--foreground,#fff) 9%,transparent);" +
    "color:var(--foreground,#fff)}" +
    "button.close:hover{background:color-mix(in oklab,var(--loss,#ef4444) 20%,transparent);" +
    "color:var(--loss,#ef4444)}" +
    "svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.5;" +
    "stroke-linecap:round;stroke-linejoin:round}" +
    ".restore{display:none}.maximized .restore{display:block}.maximized .max{display:none}";

  function build() {
    host = document.createElement("div");
    host.id = "vsx-window-controls";
    host.style.cssText = "position:fixed;top:16px;right:20px;z-index:2147483647;";
    var root = host.attachShadow({ mode: "open" });
    var bar = document.createElement("div");
    bar.className = "bar";
    var style = document.createElement("style");
    style.textContent = STYLE;
    root.appendChild(style);
    root.appendChild(bar);
    var divider = document.createElement("span");
    divider.className = "sep";
    bar.appendChild(divider);

    Object.keys(ICONS).forEach(function (command) {
      var button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", LABELS[command]);
      button.title = LABELS[command];
      if (command === "window_close") button.className = "close";
      button.innerHTML = ICONS[command];
      button.addEventListener("click", function () {
        call(command)
          .then(refresh)
          .catch(function () {});
      });
      bar.appendChild(button);
    });

    function refresh() {
      call("window_is_maximized")
        .then(function (maximized) {
          bar.classList.toggle("maximized", maximized === true);
        })
        .catch(function () {});
    }
    window.addEventListener("resize", refresh);
    refresh();

    document.documentElement.appendChild(host);
    // The site pads its top bar so nothing sits under the buttons (see top-bar.tsx).
    document.documentElement.setAttribute("data-vsx-app", "");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
