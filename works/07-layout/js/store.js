/* SoundWave — user data kept in localStorage: likes, own playlists, player settings.
   Every change fires a "sw:store" event so the interface can update itself. */

SW.store = (() => {
  "use strict";

  const KEY = "soundwave-data-v1";
  const defaults = {
    liked: [0],            // newest first
    playlists: [],         // [{ id, title, tracks: [], created }]
    volume: 0.6,
    muted: false,
    shuffle: false,
    repeat: "off",         // "off" | "all" | "one"
    session: null,         // { queue, index, listKey, position }
    readNotifications: []
  };

  let state = load();

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      return raw && typeof raw === "object" ? { ...defaults, ...raw } : { ...defaults };
    } catch {
      return { ...defaults };
    }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage disabled */ }
  }

  function changed(type, extra) {
    save();
    SW.util.emit("sw:store", { type, ...extra });
  }

  const own = (id) => state.playlists.find((p) => p.id === id);

  return {
    get: (key) => state[key],
    set(key, value) { state[key] = value; save(); },

    /* likes */
    isLiked: (id) => state.liked.includes(id),
    liked: () => state.liked.slice(),
    toggleLike(id) {
      const on = !state.liked.includes(id);
      state.liked = on ? [id, ...state.liked] : state.liked.filter((x) => x !== id);
      changed("like", { id, on });
      return on;
    },

    /* own playlists */
    playlists: () => state.playlists.slice(),
    playlist: own,
    createPlaylist(title) {
      const p = { id: "u" + Date.now().toString(36), title: title.trim().slice(0, 40), tracks: [], created: Date.now() };
      state.playlists.push(p);
      changed("playlists", { id: p.id });
      return p;
    },
    renamePlaylist(id, title) {
      const p = own(id);
      if (!p) return;
      p.title = title.trim().slice(0, 40);
      changed("playlists", { id });
    },
    deletePlaylist(id) {
      state.playlists = state.playlists.filter((p) => p.id !== id);
      changed("playlists", { id });
    },
    addToPlaylist(id, trackId) {
      const p = own(id);
      if (!p || p.tracks.includes(trackId)) return false;
      p.tracks.push(trackId);
      changed("playlists", { id });
      return true;
    },
    removeFromPlaylist(id, trackId) {
      const p = own(id);
      if (!p) return;
      p.tracks = p.tracks.filter((t) => t !== trackId);
      changed("playlists", { id });
    },

    /* notifications */
    isRead: (id) => state.readNotifications.includes(id),
    markAllRead() {
      state.readNotifications = SW.data.notifications.map((n) => n.id);
      changed("notifications");
    }
  };
})();
