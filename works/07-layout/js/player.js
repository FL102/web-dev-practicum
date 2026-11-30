/* SoundWave — audio engine and playback queue (HTMLAudioElement).
   Any element with a data-p="..." attribute is a player control or display:
   the bottom bar and the full-screen player share the same code. */

SW.player = (() => {
  "use strict";

  const { time, emit } = SW.util;
  const store = SW.store;
  const data = SW.data;

  const audio = new Audio();
  audio.preload = "metadata";

  let queue = [];          // track ids
  let index = -1;          // position of the current track in the queue
  let listKey = null;      // where the queue came from, e.g. "playlist:hits"
  let pendingSeek = 0;     // restored position, applied after metadata loads
  let dragging = false;    // user drags a progress slider

  const all = (sel) => document.querySelectorAll(sel);
  const currentId = () => (index >= 0 ? queue[index] : null);
  const isPlaying = () => !audio.paused;

  function shuffled(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* ---------------- core ---------------- */

  function play() { audio.play().catch(() => { /* blocked until a user gesture */ }); }
  function pause() { audio.pause(); }
  function toggle() {
    if (index < 0) return;
    isPlaying() ? pause() : play();
  }

  function load(i, autoplay) {
    if (!queue.length) return;
    index = (i + queue.length) % queue.length;
    audio.src = data.track(queue[index]).src;
    pendingSeek = 0;
    renderTrack();
    renderTime();
    emit("sw:player", { type: "track", id: currentId() });
    if (autoplay) play(); else renderState();
    persist();
  }

  // start playing `ids` from track `id`; key describes the source list
  function playFrom(ids, id, key = null) {
    let list = ids.slice();
    let start = Math.max(0, list.indexOf(id));
    if (store.get("shuffle")) {
      const first = list[start];
      list = [first, ...shuffled(list.filter((_, k) => k !== start))];
      start = 0;
    }
    queue = list;
    listKey = key;
    load(start, true);
    emit("sw:player", { type: "queue" });
  }

  // play a whole list; pressing again on the same list toggles pause
  function playList(ids, key) {
    if (!ids.length) return;
    if (key && key === listKey && index >= 0) { toggle(); return; }
    const first = store.get("shuffle") ? ids[Math.floor(Math.random() * ids.length)] : ids[0];
    playFrom(ids, first, key);
  }

  function next(auto = false) {
    if (!queue.length) return;
    const repeat = store.get("repeat");
    if (auto && repeat === "one") { audio.currentTime = 0; play(); return; }
    if (index < queue.length - 1) { load(index + 1, auto || isPlaying()); return; }
    if (repeat === "all" || !auto) { load(0, auto || isPlaying()); return; }
    load(0, false);                       // end of the queue: stop on the first track
  }

  function prev() {
    if (!queue.length) return;
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    load(index - 1, isPlaying());
  }

  function seek(sec) {
    if (Number.isFinite(audio.duration)) audio.currentTime = Math.min(Math.max(0, sec), audio.duration);
  }
  const seekBy = (delta) => seek(audio.currentTime + delta);

  /* ---------------- queue editing ---------------- */

  function playNext(id) {
    if (index < 0) { playFrom([id], id); return; }
    queue.splice(index + 1, 0, id);
    emit("sw:player", { type: "queue" });
    persist();
  }

  function enqueue(id) {
    if (index < 0) { playFrom([id], id); return; }
    queue.push(id);
    emit("sw:player", { type: "queue" });
    persist();
  }

  function removeAt(i) {
    if (i === index || i < 0 || i >= queue.length) return;
    queue.splice(i, 1);
    if (i < index) index--;
    emit("sw:player", { type: "queue" });
    persist();
  }

  function moveBy(i, delta) {
    const j = i + delta;
    if (i <= index || j <= index || j >= queue.length) return;   // only upcoming tracks move
    [queue[i], queue[j]] = [queue[j], queue[i]];
    emit("sw:player", { type: "queue" });
    persist();
  }

  function clearUpcoming() {
    queue = queue.slice(0, index + 1);
    emit("sw:player", { type: "queue" });
    persist();
  }

  /* ---------------- modes & volume ---------------- */

  function toggleShuffle() {
    const on = !store.get("shuffle");
    store.set("shuffle", on);
    if (on && index >= 0) {                       // shuffle only what is still to come
      queue = [...queue.slice(0, index + 1), ...shuffled(queue.slice(index + 1))];
      emit("sw:player", { type: "queue" });
    }
    renderModes();
    return on;
  }

  function cycleRepeat() {
    const order = ["off", "all", "one"];
    const mode = order[(order.indexOf(store.get("repeat")) + 1) % order.length];
    store.set("repeat", mode);
    renderModes();
    return mode;
  }

  function setVolume(v) {
    audio.volume = Math.min(1, Math.max(0, v));
    store.set("volume", audio.volume);
    if (audio.volume > 0 && audio.muted) { audio.muted = false; store.set("muted", false); }
    renderModes();
  }

  function toggleMute() {
    audio.muted = !audio.muted;
    store.set("muted", audio.muted);
    renderModes();
  }

  /* ---------------- persistence ---------------- */

  function persist() {
    store.set("session", { queue, index, listKey, position: Math.floor(audio.currentTime || pendingSeek || 0) });
  }

  function restore() {
    const s = store.get("session");
    const valid = s && Array.isArray(s.queue) && s.queue.length &&
      s.queue.every((id) => data.track(id)) && s.index >= 0 && s.index < s.queue.length;
    queue = valid ? s.queue : [0, 1, 2, 3];
    index = valid ? s.index : 0;
    listKey = valid ? s.listKey : "recs";
    audio.src = data.track(queue[index]).src;
    pendingSeek = valid ? s.position || 0 : 0;
    audio.volume = store.get("volume");
    audio.muted = store.get("muted");
  }

  /* ---------------- rendering ---------------- */

  function fill(range) {
    range.style.setProperty("--p", `${(range.value / (Number(range.max) || 1)) * 100}%`);
  }

  function renderTrack() {
    const id = currentId();
    if (id === null) return;
    const t = data.track(id);
    const al = data.album(t.album);
    all('[data-p="title"]').forEach((el) => { el.textContent = t.title; });
    all('[data-p="artist"]').forEach((el) => {
      el.textContent = t.artist;
      if (el.tagName === "A") el.href = `#/artist/${encodeURIComponent(t.artist)}`;
    });
    all('[data-p="album"]').forEach((el) => {
      el.textContent = al.title;
      if (el.tagName === "A") el.href = `#/album/${al.id}`;
    });
    all('[data-p="cover"]').forEach((el) => { el.src = t.cover; });
    all('[data-p="backdrop"]').forEach((el) => { el.style.backgroundImage = `url("${t.cover}")`; });
    renderLike();

    if ("mediaSession" in navigator && "MediaMetadata" in window) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: al.title });
    }
  }

  function renderLike() {
    const id = currentId();
    const on = id !== null && store.isLiked(id);
    all('[data-p="like"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", on ? "Убрать из любимых" : "Добавить в любимые");
    });
  }

  function renderState() {
    const playing = isPlaying();
    document.documentElement.dataset.playing = String(playing);
    all('[data-p="play"]').forEach((b) => {
      b.querySelector("use").setAttribute("href", playing ? "#i-pause" : "#i-play");
      b.setAttribute("aria-label", playing ? "Пауза" : "Воспроизвести");
    });
    emit("sw:player", { type: "state", playing });
  }

  function renderTime() {
    const d = Number.isFinite(audio.duration) ? audio.duration : (data.track(currentId())?.dur || 0);
    all('[data-p="seek"]').forEach((r) => {
      r.max = Math.max(1, Math.floor(d));
      if (!dragging) r.value = Math.floor(audio.currentTime || pendingSeek);
      fill(r);
    });
    if (!dragging) {
      all('[data-p="cur"]').forEach((el) => { el.textContent = time(audio.currentTime || pendingSeek); });
    }
    all('[data-p="dur"]').forEach((el) => { el.textContent = time(d); });
  }

  function renderModes() {
    const shuffle = store.get("shuffle");
    const repeat = store.get("repeat");
    const labels = { off: "Повтор выключен", all: "Повтор очереди", one: "Повтор трека" };
    all('[data-p="shuffle"]').forEach((b) => b.setAttribute("aria-pressed", String(shuffle)));
    all('[data-p="repeat"]').forEach((b) => {
      b.setAttribute("aria-pressed", String(repeat !== "off"));
      b.dataset.mode = repeat;
      b.setAttribute("aria-label", labels[repeat]);
      b.title = labels[repeat];
    });
    const vol = audio.muted ? 0 : Math.round(audio.volume * 100);
    all('[data-p="volume"]').forEach((r) => { r.value = vol; fill(r); });
    all('[data-p="mute"]').forEach((b) => {
      b.querySelector("use").setAttribute("href", vol === 0 ? "#i-mute" : "#i-volume");
      b.setAttribute("aria-label", vol === 0 ? "Включить звук" : "Выключить звук");
    });
  }

  /* ---------------- events ---------------- */

  audio.addEventListener("play", renderState);
  audio.addEventListener("pause", () => { renderState(); persist(); });
  audio.addEventListener("loadedmetadata", () => {
    if (pendingSeek) { audio.currentTime = Math.min(pendingSeek, audio.duration - 1); pendingSeek = 0; }
    renderTime();
  });
  let lastSave = 0;
  audio.addEventListener("timeupdate", () => {
    renderTime();
    if (Date.now() - lastSave > 5000) { lastSave = Date.now(); persist(); }
  });
  audio.addEventListener("ended", () => next(true));
  audio.addEventListener("error", () => {
    if (audio.src) emit("sw:toast", { text: "Не удалось загрузить трек. Проверьте, что папка audio лежит рядом с index.html." });
  });
  window.addEventListener("pagehide", persist);

  // buttons (delegated, so controls rendered later also work)
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-p]");
    if (!b) return;
    switch (b.dataset.p) {
      case "play": toggle(); break;
      case "next": next(); break;
      case "prev": prev(); break;
      case "shuffle": emit("sw:toast", { text: toggleShuffle() ? "Перемешивание включено" : "Перемешивание выключено" }); break;
      case "repeat": {
        const m = cycleRepeat();
        emit("sw:toast", { text: { off: "Повтор выключен", all: "Повтор всей очереди", one: "Повтор одного трека" }[m] });
        break;
      }
      case "mute": toggleMute(); break;
      case "like": {
        const id = currentId();
        if (id !== null) store.toggleLike(id);
        break;
      }
    }
  });

  document.addEventListener("input", (e) => {
    const r = e.target.closest('input[data-p]');
    if (!r) return;
    if (r.dataset.p === "seek") {
      dragging = true;
      fill(r);
      all('[data-p="cur"]').forEach((el) => { el.textContent = time(Number(r.value)); });
    }
    if (r.dataset.p === "volume") setVolume(r.value / 100);
  });
  document.addEventListener("change", (e) => {
    const r = e.target.closest('input[data-p="seek"]');
    if (!r) return;
    dragging = false;
    seek(Number(r.value));
    renderTime();
  });

  document.addEventListener("sw:store", (e) => { if (e.detail.type === "like") renderLike(); });

  if ("mediaSession" in navigator) {
    const ms = navigator.mediaSession;
    ms.setActionHandler("play", play);
    ms.setActionHandler("pause", pause);
    ms.setActionHandler("nexttrack", () => next());
    ms.setActionHandler("previoustrack", prev);
  }

  function init() {
    restore();
    renderTrack();
    renderTime();
    renderState();
    renderModes();
    emit("sw:player", { type: "queue" });
  }

  return {
    init, play, pause, toggle, next, prev, seek, seekBy, setVolume, toggleMute,
    toggleShuffle, cycleRepeat, playFrom, playList, playNext, enqueue, removeAt, moveBy, clearUpcoming,
    jump: (i) => load(i, true),
    currentId, isPlaying,
    queue: () => queue.slice(),
    index: () => index,
    listKey: () => listKey,
    volume: () => (audio.muted ? 0 : audio.volume),
    renderAll() { renderTrack(); renderTime(); renderState(); renderModes(); }
  };
})();
