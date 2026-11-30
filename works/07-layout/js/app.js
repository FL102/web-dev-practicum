/* SoundWave — Desktop / Mobile view switching (manual + automatic).
   Layout itself lives in css/style.css; this file only sets html[data-layout].
   Player, pages and the rest of the interface live in data/store/player/views/ui.js. */
(() => {
  "use strict";

  const root = document.documentElement;
  const BREAKPOINT = "(max-width: 768px)";
  const mq = window.matchMedia(BREAKPOINT);
  const viewport = document.querySelector('meta[name="viewport"]');
  const STORAGE_KEY = "soundwave-view";

  /* ---------------- Desktop / Mobile switching ---------------- */

  const store = {
    get() { try { return localStorage.getItem(STORAGE_KEY); } catch { return null; } },
    set(v) { try { localStorage.setItem(STORAGE_KEY, v); } catch { /* private mode */ } }
  };

  let mode = store.get() || "auto";       // "auto" | "desktop" | "mobile"
  let narrowDevice = mq.matches;          // remembered before we change the viewport meta

  function applyLayout() {
    const layout = mode === "auto" ? (mq.matches ? "mobile" : "desktop") : mode;
    root.dataset.mode = mode;
    root.dataset.layout = layout;

    document.querySelectorAll(".view-switch [data-view]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.view === mode));
    });
  }

  function setMode(next) {
    mode = next;
    store.set(mode);

    // "Desktop" on a phone: render the page at desktop width, like the
    // "desktop site" option in mobile browsers.
    if (narrowDevice || mode === "desktop") {
      viewport.content = mode === "desktop" && narrowDevice
        ? "width=1280"
        : "width=device-width, initial-scale=1";
    }
    applyLayout();
  }

  // Auto mode: react to window width changes through the media query.
  mq.addEventListener("change", (e) => {
    if (viewport.content.startsWith("width=device-width")) narrowDevice = e.matches;
    if (mode === "auto") applyLayout();
  });

  document.querySelectorAll(".view-switch [data-view]").forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.view));
  });

  setMode(mode);
})();
