/* SoundWave — interface glue: click delegation, track menu, queue drawer,
   full-screen player, dialogs, toasts, notifications, keyboard shortcuts. */

SW.ui = (() => {
  "use strict";

  const { esc, time, count, emit } = SW.util;
  const data = SW.data;
  const store = SW.store;
  const player = SW.player;
  const views = SW.views;
  const TRACKS = ["трек", "трека", "треков"];

  const $ = (id) => document.getElementById(id);
  const icon = (name, cls = "icon") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

  /* ================= toasts ================= */

  const toasts = $("toasts");
  function toast(text, action) {
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `<span>${esc(text)}</span>`;
    if (action) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "toast__action";
      b.textContent = action.label;
      b.addEventListener("click", () => { action.run(); el.remove(); });
      el.append(b);
    }
    toasts.append(el);
    while (toasts.children.length > 3) toasts.firstElementChild.remove();
    setTimeout(() => el.classList.add("is-leaving"), 3200);
    setTimeout(() => el.remove(), 3600);
  }
  document.addEventListener("sw:toast", (e) => toast(e.detail.text));

  /* ================= sync of repeated controls ================= */

  function syncLikes() {
    document.querySelectorAll('[data-action="like"]').forEach((b) => {
      const id = Number(b.dataset.id);
      const on = store.isLiked(id);
      b.setAttribute("aria-pressed", String(on));
      const title = data.track(id).title;
      b.setAttribute("aria-label", `${on ? "Убрать из любимых" : "В любимые"}: ${title}`);
    });
    document.querySelectorAll('[data-count="liked"]').forEach((el) => {
      el.textContent = count(store.liked().length, TRACKS);
    });
  }

  function syncNowPlaying() {
    const id = player.currentId();
    const playing = player.isPlaying();
    const key = player.listKey();
    document.querySelectorAll(".row[data-id], .track[data-id]").forEach((r) => {
      const cur = Number(r.dataset.id) === id;
      r.classList.toggle("is-current", cur);
      r.classList.toggle("is-playing", cur && playing);
    });
    document.querySelectorAll('[data-action="play-list"]').forEach((b) => {
      const on = playing && b.dataset.key === key;
      b.classList.toggle("is-playing", on);
      const use = b.querySelector("use");
      if (use) use.setAttribute("href", on ? "#i-pause" : "#i-play");
      const label = b.querySelector("span");
      if (label) label.textContent = on ? "Пауза" : "Слушать";
    });
  }

  document.addEventListener("sw:player", (e) => {
    syncNowPlaying();
    if (e.detail.type !== "state" && !queueEl.hidden) renderQueue();
  });
  document.addEventListener("sw:view", () => { syncLikes(); syncNowPlaying(); closeMenu(); });
  document.addEventListener("sw:store", (e) => {
    if (e.detail.type === "like") syncLikes();
    if (e.detail.type === "playlists") renderSidebarPlaylists();
  });

  /* ================= popup menus (track, notifications, profile) ================= */

  const menu = $("menu");
  let menuTrigger = null;

  function openMenu(trigger, html, label) {
    closeMenu();
    menuTrigger = trigger;
    menu.innerHTML = html;
    menu.setAttribute("aria-label", label);
    menu.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    placeMenu();
    (menu.querySelector("[role=menuitem]") || menu).focus();
  }

  // position: fixed next to the trigger, flipped up / left when there is no room
  function placeMenu() {
    if (menu.hidden || !menuTrigger) return;
    const r = menuTrigger.getBoundingClientRect();
    const w = menu.offsetWidth, h = menu.offsetHeight;
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    let left = Math.min(r.right - w, vw - w - 8);
    left = Math.max(8, left);
    let top = r.bottom + 6;
    if (top + h > vh - 8) top = Math.max(8, r.top - h - 6);
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
  }

  function closeMenu(returnFocus = false) {
    if (menu.hidden) return;
    menu.hidden = true;
    menu.innerHTML = "";
    if (menuTrigger) {
      menuTrigger.setAttribute("aria-expanded", "false");
      if (returnFocus) menuTrigger.focus();
    }
    menuTrigger = null;
  }

  const item = (action, text, ic, attrs = "") =>
    `<button type="button" role="menuitem" class="menu__item" data-action="${action}" ${attrs}>${icon(ic)}<span>${text}</span></button>`;

  function trackMenu(trigger, id) {
    const t = data.track(id);
    const liked = store.isLiked(id);
    openMenu(trigger, `
      <p class="menu__head"><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></p>
      ${item("play-next", "Играть следующим", "next", `data-id="${id}"`)}
      ${item("enqueue", "Добавить в очередь", "queue", `data-id="${id}"`)}
      ${item("add-to-playlist", "Добавить в плейлист", "plus", `data-id="${id}"`)}
      ${item("like", liked ? "Убрать из любимых" : "Добавить в любимые", "heart", `data-id="${id}"`)}
      <hr class="menu__sep">
      ${item("goto", "Перейти к альбому", "disc", `data-href="#/album/${t.album}"`)}
      ${item("goto", "Перейти к исполнителю", "user", `data-href="#/artist/${encodeURIComponent(t.artist)}"`)}
      ${item("copy", "Скопировать название", "copy", `data-id="${id}"`)}
    `, `Действия: ${t.title}`);
  }

  function playlistPicker(trigger, id) {
    const own = store.playlists();
    openMenu(trigger, `
      <p class="menu__head"><b>Добавить в плейлист</b><span>${esc(data.track(id).title)}</span></p>
      ${own.map((p) => item("add-to", esc(p.title), p.tracks.includes(id) ? "check" : "music", `data-id="${id}" data-playlist="${esc(p.id)}"`)).join("")}
      ${own.length ? '<hr class="menu__sep">' : ""}
      ${item("create-playlist", "Новый плейлист…", "plus", `data-id="${id}"`)}
    `, "Выбор плейлиста");
  }

  function notificationsMenu(trigger) {
    openMenu(trigger, `
      <p class="menu__head"><b>Уведомления</b></p>
      ${data.notifications.map((n) => `
        <a role="menuitem" class="menu__item menu__note ${store.isRead(n.id) ? "" : "is-new"}" href="${n.href}">
          <span>${esc(n.text)}</span><small>${n.time}</small>
        </a>`).join("")}
    `, "Уведомления");
    store.markAllRead();
    syncBell();
  }

  function profileMenu(trigger) {
    openMenu(trigger, `
      <p class="menu__head"><b>Мой профиль</b><span>${count(store.liked().length, TRACKS)} в любимых, плейлистов: ${store.playlists().length}</span></p>
      ${item("goto", "Моя коллекция", "library", 'data-href="#/collection"')}
      ${item("shortcuts", "Горячие клавиши", "keyboard")}
      <hr class="menu__sep">
      ${item("reset", "Сбросить мои данные", "trash")}
    `, "Профиль");
  }

  function syncBell() {
    const unread = data.notifications.some((n) => !store.isRead(n.id));
    document.querySelectorAll(".header__bell .dot").forEach((d) => { d.hidden = !unread; });
  }

  // arrow keys inside an open menu
  menu.addEventListener("keydown", (e) => {
    const items = [...menu.querySelectorAll("[role=menuitem]")];
    const i = items.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
    if (e.key === "Tab") closeMenu();
  });
  menu.addEventListener("click", (e) => { if (e.target.closest("a[role=menuitem]")) closeMenu(); });
  window.addEventListener("resize", () => closeMenu());
  window.addEventListener("scroll", () => closeMenu(), { passive: true });

  /* ================= dialogs ================= */

  const dlgPlaylist = $("dlg-playlist");
  const dlgConfirm = $("dlg-confirm");
  const dlgKeys = $("dlg-keys");
  let playlistDialogCtx = null;   // { mode: "create" | "rename", trackId?, playlistId? }

  function openPlaylistDialog(ctx) {
    playlistDialogCtx = ctx;
    const input = dlgPlaylist.querySelector("input");
    const rename = ctx.mode === "rename";
    dlgPlaylist.querySelector("h2").textContent = rename ? "Переименовать плейлист" : "Новый плейлист";
    dlgPlaylist.querySelector('button[value="ok"]').textContent = rename ? "Сохранить" : "Создать";
    input.value = rename ? store.playlist(ctx.playlistId).title : "";
    dlgPlaylist.showModal();
    input.focus();
    input.select();
  }

  dlgPlaylist.addEventListener("close", () => {
    const name = dlgPlaylist.querySelector("input").value.trim();
    const ctx = playlistDialogCtx;
    playlistDialogCtx = null;
    if (dlgPlaylist.returnValue !== "ok" || !name || !ctx) return;
    if (ctx.mode === "rename") {
      store.renamePlaylist(ctx.playlistId, name);
      toast("Плейлист переименован");
      return;
    }
    const p = store.createPlaylist(name);
    if (Number.isInteger(ctx.trackId)) {
      store.addToPlaylist(p.id, ctx.trackId);
      toast(`Создан плейлист «${p.title}», трек добавлен`, { label: "Открыть", run: () => { location.hash = `#/playlist/${p.id}`; } });
    } else {
      toast(`Создан плейлист «${p.title}»`);
      location.hash = `#/playlist/${p.id}`;
    }
  });

  function confirmDialog(title, text, okLabel) {
    dlgConfirm.querySelector("h2").textContent = title;
    dlgConfirm.querySelector("p").textContent = text;
    dlgConfirm.querySelector('button[value="ok"]').textContent = okLabel;
    dlgConfirm.returnValue = "";
    dlgConfirm.showModal();
    return new Promise((resolve) => {
      dlgConfirm.addEventListener("close", () => resolve(dlgConfirm.returnValue === "ok"), { once: true });
    });
  }

  // click on the backdrop or on a [data-close] button closes a dialog
  document.querySelectorAll("dialog").forEach((d) => {
    d.addEventListener("click", (e) => {
      if (e.target === d || e.target.closest("[data-close]")) d.close("cancel");
    });
  });

  /* ================= queue drawer ================= */

  const queueEl = $("queue");
  const queueBody = $("queue-body");

  function renderQueue() {
    const q = player.queue();
    const cur = player.index();
    const upcoming = q.map((id, i) => ({ id, i })).filter((x) => x.i > cur);
    const line = ({ id, i }, now = false) => {
      const t = data.track(id);
      return `
        <li class="q-item ${now ? "is-now" : ""}">
          <button type="button" class="q-item__main" data-action="${now ? "toggle" : "jump"}" data-index="${i}">
            <img src="${t.cover}" alt="" width="200" height="200">
            <span class="q-item__info"><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></span>
            ${now ? '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>' : `<span class="q-item__time">${time(t.dur)}</span>`}
          </button>
          ${now ? "" : `
          <span class="q-item__tools">
            <button type="button" class="icon-btn icon-btn--sm" data-action="q-up" data-index="${i}" aria-label="Выше" ${i === cur + 1 ? "disabled" : ""}>${icon("up")}</button>
            <button type="button" class="icon-btn icon-btn--sm" data-action="q-down" data-index="${i}" aria-label="Ниже" ${i === q.length - 1 ? "disabled" : ""}>${icon("down")}</button>
            <button type="button" class="icon-btn icon-btn--sm" data-action="q-remove" data-index="${i}" aria-label="Убрать из очереди">${icon("close")}</button>
          </span>`}
        </li>`;
    };
    queueBody.innerHTML = cur < 0 ? "" : `
      <h3 class="queue__label">Сейчас играет</h3>
      <ul class="q-list">${line({ id: q[cur], i: cur }, true)}</ul>
      <div class="queue__next">
        <h3 class="queue__label">Далее, ${count(upcoming.length, TRACKS)}</h3>
        ${upcoming.length ? '<button type="button" class="link-btn" data-action="q-clear">Очистить</button>' : ""}
      </div>
      ${upcoming.length ? `<ul class="q-list">${upcoming.map((x) => line(x)).join("")}</ul>`
        : '<p class="queue__empty">После этого трека ничего не запланировано. Добавляйте треки через меню «⋯».</p>'}`;
  }

  function toggleQueue(force) {
    const open = force ?? queueEl.hidden;
    queueEl.hidden = !open;
    document.documentElement.classList.toggle("queue-open", open);
    document.querySelectorAll('[data-action="queue"]').forEach((b) => b.setAttribute("aria-expanded", String(open)));
    if (open) { renderQueue(); queueEl.querySelector(".drawer__close").focus(); }
  }

  /* ================= full-screen player ================= */

  const fs = $("fs");
  let fsReturn = null;

  function toggleFullscreen(force) {
    const open = force ?? fs.hidden;
    if (open === !fs.hidden) return;
    if (open) {
      fsReturn = document.activeElement;
      fs.hidden = false;
      document.documentElement.classList.add("fs-open");
      player.renderAll();
      fs.querySelector(".fs__close").focus();
    } else {
      fs.hidden = true;
      document.documentElement.classList.remove("fs-open");
      fsReturn?.focus?.();
    }
  }
  fs.addEventListener("click", (e) => { if (e.target.closest("a[href^='#/']")) toggleFullscreen(false); });

  /* ================= sidebar: own playlists ================= */

  function renderSidebarPlaylists() {
    const ul = $("side-own");
    const own = store.playlists();
    ul.innerHTML = own.map((p) => {
      const cover = p.tracks.length ? data.track(p.tracks[0]).cover : null;
      return `<li><a class="side-pl__item" href="#/playlist/${esc(p.id)}">${cover
        ? `<img class="side-pl__cover" src="${cover}" alt="" width="28" height="28">`
        : `<span class="side-pl__icon">${icon("music")}</span>`}<span class="side-pl__name">${esc(p.title)}</span></a></li>`;
    }).join("");
  }

  /* ================= clipboard ================= */

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.append(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast("Скопировано в буфер обмена");
  }

  /* ================= click delegation ================= */

  let navCount = 0;
  window.addEventListener("hashchange", () => { navCount++; });

  document.addEventListener("click", async (e) => {
    // close the popup menu on any click outside it
    if (!menu.hidden && !e.target.closest("#menu") && !e.target.closest("[aria-expanded='true']")) closeMenu();

    const el = e.target.closest("[data-action]");
    if (!el) return;
    const a = el.dataset.action;
    const id = el.dataset.id !== undefined ? Number(el.dataset.id) : null;
    const key = el.dataset.key;

    switch (a) {
      case "play": {
        if (id === player.currentId() && key === player.listKey()) player.toggle();
        else player.playFrom(views.resolve(key), id, key);
        break;
      }
      case "play-list": player.playList(views.resolve(key), key); break;
      case "shuffle-list": {
        if (!SW.store.get("shuffle")) player.toggleShuffle();
        const ids = views.resolve(key);
        player.playFrom(ids, ids[Math.floor(Math.random() * ids.length)], key);
        break;
      }
      case "like": {
        const on = store.toggleLike(id);
        toast(on ? "Добавлено в любимые" : "Убрано из любимых");
        closeMenu();
        break;
      }
      case "menu":
        if (menuTrigger === el) closeMenu(); else trackMenu(el, id);
        break;
      case "play-next":
        player.playNext(id); closeMenu(true);
        toast(`«${data.track(id).title}» зазвучит следующим`);
        break;
      case "enqueue":
        player.enqueue(id); closeMenu(true);
        toast(`«${data.track(id).title}» добавлен в очередь`);
        break;
      case "add-to-playlist": playlistPicker(menuTrigger || el, id); break;
      case "add-to": {
        const pid = el.dataset.playlist;
        const added = store.addToPlaylist(pid, id);
        closeMenu(true);
        toast(added ? `Добавлено в «${store.playlist(pid).title}»` : "Этот трек уже есть в плейлисте");
        break;
      }
      case "create-playlist":
        closeMenu();
        openPlaylistDialog({ mode: "create", trackId: id ?? undefined });
        break;
      case "rename-playlist": openPlaylistDialog({ mode: "rename", playlistId: el.dataset.playlist }); break;
      case "delete-playlist": {
        const p = store.playlist(el.dataset.playlist);
        if (p && await confirmDialog("Удалить плейлист?", `Плейлист «${p.title}» будет удалён. Сами треки останутся в каталоге.`, "Удалить")) {
          store.deletePlaylist(p.id);
          location.hash = "#/collection";
          toast(`Плейлист «${p.title}» удалён`);
        }
        break;
      }
      case "remove-from-playlist": {
        const pid = el.dataset.playlist;
        store.removeFromPlaylist(pid, id);
        toast("Трек убран из плейлиста", { label: "Вернуть", run: () => store.addToPlaylist(pid, id) });
        break;
      }
      case "goto": closeMenu(); location.hash = el.dataset.href; break;
      case "copy": {
        const t = data.track(id);
        closeMenu(true);
        copy(`${t.title} — ${t.artist}`);
        break;
      }
      case "back":
        e.preventDefault();
        if (navCount > 0) history.back(); else location.hash = "#/";
        break;
      case "search": views.search(el.dataset.q); break;
      case "queue": toggleQueue(); break;
      case "queue-close": toggleQueue(false); break;
      case "toggle": player.toggle(); break;
      case "jump": player.jump(Number(el.dataset.index)); break;
      case "q-up": player.moveBy(Number(el.dataset.index), -1); break;
      case "q-down": player.moveBy(Number(el.dataset.index), 1); break;
      case "q-remove": player.removeAt(Number(el.dataset.index)); break;
      case "q-clear": player.clearUpcoming(); toast("Очередь очищена"); break;
      case "fs-open": toggleFullscreen(true); break;
      case "fs-close": toggleFullscreen(false); break;
      case "notifications":
        if (menuTrigger === el) closeMenu(); else notificationsMenu(el);
        break;
      case "profile":
        if (menuTrigger === el) closeMenu(); else profileMenu(el);
        break;
      case "shortcuts": closeMenu(); dlgKeys.showModal(); break;
      case "reset":
        closeMenu();
        if (await confirmDialog("Сбросить данные?", "Любимые треки, ваши плейлисты, очередь и настройки плеера будут удалены из этого браузера.", "Сбросить")) {
          try { localStorage.removeItem("soundwave-data-v1"); } catch { /* ignore */ }
          location.hash = "#/";
          location.reload();
        }
        break;
      case "premium": toast("Это учебный проект: оплата не подключена, все функции уже доступны."); break;
      case "focus-search":
        setTimeout(() => $("q").focus(), 0);
        break;
    }
  });

  /* ================= search field ================= */

  const q = $("q");
  let searchTimer;
  q.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => views.search(q.value), 150);
  });
  q.closest("form").addEventListener("submit", (e) => { e.preventDefault(); views.search(q.value); });
  q.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { q.value = ""; views.search(""); q.blur(); }
  });

  /* ================= keyboard shortcuts ================= */

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!menu.hidden) { closeMenu(true); return; }
      if (!fs.hidden) { toggleFullscreen(false); return; }
      if (!queueEl.hidden) { toggleQueue(false); return; }
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector("dialog[open]")) return;
    if (e.target.closest("input, textarea, select, [contenteditable]")) return;
    const onButton = e.target.closest("button, a, [role=menuitem]");

    const k = e.key;
    const map = {
      " ": () => { if (onButton) return false; player.toggle(); },
      k: () => player.toggle(),
      ArrowRight: () => (e.shiftKey ? player.next() : player.seekBy(5)),
      ArrowLeft: () => (e.shiftKey ? player.prev() : player.seekBy(-5)),
      ArrowUp: () => { if (!e.shiftKey) return false; player.setVolume(player.volume() + 0.05); },
      ArrowDown: () => { if (!e.shiftKey) return false; player.setVolume(player.volume() - 0.05); },
      n: () => player.next(),
      p: () => player.prev(),
      m: () => player.toggleMute(),
      l: () => { const id = player.currentId(); if (id !== null) toast(store.toggleLike(id) ? "Добавлено в любимые" : "Убрано из любимых"); },
      s: () => toast(player.toggleShuffle() ? "Перемешивание включено" : "Перемешивание выключено"),
      r: () => toast({ off: "Повтор выключен", all: "Повтор всей очереди", one: "Повтор одного трека" }[player.cycleRepeat()]),
      q: () => toggleQueue(),
      f: () => toggleFullscreen(),
      "/": () => q.focus(),
      "?": () => dlgKeys.showModal()
    };
    // Russian keyboard layout: same physical keys
    const ru = { л: "k", т: "n", з: "p", ь: "m", д: "l", ы: "s", к: "r", й: "q", а: "f", ".": "/", ",": "?" };
    const fn = map[k] || map[k.toLowerCase()] || map[ru[k.toLowerCase()]];
    if (!fn) return;
    if (fn() !== false) e.preventDefault();
  });

  function init() {
    renderSidebarPlaylists();
    syncBell();
    syncLikes();
    syncNowPlaying();
  }

  return { init, toast, toggleQueue, toggleFullscreen };
})();

/* ================= home page tabs (static markup) ================= */
(() => {
  "use strict";
  const tabs = document.querySelectorAll('#view-home [role="tab"]');
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
    });
  });
})();

/* ================= start ================= */
SW.player.init();
SW.views.init();
SW.ui.init();
