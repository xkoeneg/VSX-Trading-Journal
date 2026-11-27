// The journal window has no Windows title bar (see tauri.conf.json), so the page gets its own:
//   * the top 40 px of the window (and the top bar) move it when pressed; a double press maximizes;
//   * three small buttons (minimize, maximize / restore, close) sit in the top right corner.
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
    window_minimize: '<svg viewBox="0 0 10 10"><path d="M0 5.5h10" /></svg>',
    window_toggle_maximize:
      '<svg class="max" viewBox="0 0 10 10"><rect x="0.5" y="0.5" width="9" height="9" /></svg>' +
      '<svg class="restore" viewBox="0 0 10 10"><rect x="0.5" y="2.5" width="7" height="7" />' +
      '<path d="M2.5 2.5V0.5h7v7h-2" /></svg>',
    window_close: '<svg viewBox="0 0 10 10"><path d="M0.5 0.5l9 9M9.5 0.5l-9 9" /></svg>',
  };
  var LABELS = {
    window_minimize: "Minimize",
    window_toggle_maximize: "Maximize",
    window_close: "Close",
  };

  var STYLE =
    ":host{all:initial}" +
    ".bar{display:flex;height:32px;font-family:system-ui,sans-serif}" +
    "button{all:unset;box-sizing:border-box;display:grid;place-items:center;width:46px;height:32px;" +
    "cursor:default;color:var(--foreground,#e5e5e5);}" +
    "button:hover{background:color-mix(in srgb,var(--foreground,#fff) 12%,transparent)}" +
    "button.close:hover{background:#e81123;color:#fff}" +
    "svg{width:10px;height:10px;fill:none;stroke:currentColor;stroke-width:1}" +
    ".restore{display:none}.maximized .restore{display:block}.maximized .max{display:none}";

  function build() {
    host = document.createElement("div");
    host.id = "vsx-window-controls";
    host.style.cssText = "position:fixed;top:0;right:0;z-index:2147483647;";
    var root = host.attachShadow({ mode: "open" });
    var bar = document.createElement("div");
    bar.className = "bar";
    var style = document.createElement("style");
    style.textContent = STYLE;
    root.appendChild(style);
    root.appendChild(bar);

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
