/* SoundWave — catalogue data and small shared helpers.
   Plain script (no ES modules) so the page also works from file://. */

window.SW = window.SW || {};

SW.data = (() => {
  "use strict";

  // Audio: Kevin MacLeod (incompetech.com), CC BY 4.0. "source" = real track name.
  const tracks = [
    { id: 0, title: "Свет внутри",    artist: "Luna Vista",     album: "eternal",  genre: "ambient", cover: "images/tr-1.jpg",        src: "audio/track-0.mp3", dur: 126, plays: 1840320, prevRank: 5, source: "Dreamy Flashback" },
    { id: 1, title: "Город засыпает", artist: "Анна Крой",      album: "moments",  genre: "lounge",  cover: "images/tr-2.jpg",        src: "audio/track-1.mp3", dur: 193, plays: 1275400, prevRank: 6, source: "Lobby Time" },
    { id: 2, title: "Параллели",      artist: "Solar Mind",     album: "parallel", genre: "chill",   cover: "images/tr-3.jpg",        src: "audio/track-2.mp3", dur: 177, plays: 986210,  prevRank: 8, source: "Deliberate Thought" },
    { id: 3, title: "Новый мир",      artist: "The Weekenders", album: "neon",     genre: "pop",     cover: "images/tr-4.jpg",        src: "audio/track-3.mp3", dur: 126, plays: 2410870, prevRank: 2, source: "Easy Lemon" },
    { id: 4, title: "Eternal",        artist: "Luna Vista",     album: "eternal",  genre: "ambient", cover: "images/al-eternal.jpg",  src: "audio/track-4.mp3", dur: 184, plays: 3120455, prevRank: 1, source: "Floating Cities" },
    { id: 5, title: "Neon Lights",    artist: "The Weekenders", album: "neon",     genre: "indie",   cover: "images/al-neon.jpg",     src: "audio/track-5.mp3", dur: 136, plays: 2804112, prevRank: 4, source: "Sneaky Snitch" },
    { id: 6, title: "Моменты",        artist: "Анна Крой",      album: "moments",  genre: "pop",     cover: "images/al-moments.jpg",  src: "audio/track-6.mp3", dur: 205, plays: 1530998, prevRank: 3, source: "Carefree" },
    { id: 7, title: "Parallel",       artist: "Solar Mind",     album: "parallel", genre: "lounge",  cover: "images/al-parallel.jpg", src: "audio/track-7.mp3", dur: 189, plays: 1102345, prevRank: 7, source: "Local Forecast - Elevator" }
  ];

  const albums = [
    { id: "eternal",  title: "Eternal",     artist: "Luna Vista",     type: "Альбом", year: 2026, cover: "images/al-eternal.jpg",  tracks: [4, 0], isNew: true },
    { id: "neon",     title: "Neon Lights", artist: "The Weekenders", type: "Альбом", year: 2026, cover: "images/al-neon.jpg",     tracks: [5, 3] },
    { id: "moments",  title: "Моменты",     artist: "Анна Крой",      type: "Альбом", year: 2026, cover: "images/al-moments.jpg",  tracks: [6, 1] },
    { id: "parallel", title: "Parallel",    artist: "Solar Mind",     type: "EP",     year: 2026, cover: "images/al-parallel.jpg", tracks: [7, 2], isNew: true }
  ];

  const playlists = [
    { id: "hits",   title: "Хиты 2026",     cover: "images/pl-hits.jpg",     desc: "Самое заслушанное за год.",                tracks: [4, 5, 3, 0, 6] },
    { id: "work",   title: "Для работы",    cover: "images/pl-work.jpg",     desc: "Спокойный фон, который не отвлекает.",     tracks: [2, 1, 7, 4] },
    { id: "road",   title: "В дороге",      cover: "images/pl-road.jpg",     desc: "Ритм для долгой поездки.",                 tracks: [5, 3, 6, 7] },
    { id: "relax",  title: "Релакс",        cover: "images/pl-relax.jpg",    desc: "Медленно, мягко, без резких переходов.",   tracks: [0, 4, 2, 1] },
    { id: "gym",    title: "Тренировки",    cover: "images/pl-gym.jpg",      desc: "Бодрые треки для зала и пробежки.",        tracks: [5, 3, 6] },
    { id: "travel", title: "Путешествия",   cover: "images/al-parallel.jpg", desc: "Для вокзалов, аэропортов и окна поезда.",  tracks: [7, 4, 0] },
    { id: "p2026",  title: "Плейлист 2026", cover: "images/pl-trip.jpg",     desc: "Подборка редакции SoundWave.",             tracks: [6, 1, 3] }
  ];

  const genres = [
    { id: "ambient", title: "Эмбиент", from: "#4C1D95", to: "#2563EB" },
    { id: "lounge",  title: "Лаунж",   from: "#9D174D", to: "#C04BFF" },
    { id: "chill",   title: "Чилл",    from: "#065F46", to: "#2DD4BF" },
    { id: "pop",     title: "Поп",     from: "#C2410C", to: "#F472B6" },
    { id: "indie",   title: "Инди",    from: "#3730A3", to: "#8B5CF6" }
  ];

  const podcasts = [
    { id: "inside", title: "Звук изнутри",    author: "SoundWave Studio", cover: "images/tr-3.jpg",  desc: "Звукорежиссёры рассказывают, как собирают трек от демо до релиза." },
    { id: "hits",   title: "Как делают хиты", author: "Анна Крой",         cover: "images/al-neon.jpg", desc: "Разборы известных песен: гармония, аранжировка, сведение." }
  ];

  const notifications = [
    { id: 1, text: "Luna Vista выпустила альбом «Eternal»", href: "#/album/eternal", time: "2 ч назад" },
    { id: 2, text: "Плейлист «Хиты 2026» обновлён", href: "#/playlist/hits", time: "вчера" },
    { id: 3, text: "Solar Mind: новый EP «Parallel»", href: "#/album/parallel", time: "3 дня назад" }
  ];

  const byId = (list, id) => list.find((x) => x.id === id);

  return {
    tracks, albums, playlists, genres, podcasts, notifications,
    track: (id) => tracks[id],
    album: (id) => byId(albums, id),
    playlist: (id) => byId(playlists, id),
    genre: (id) => byId(genres, id),
    artists: () => [...new Set(tracks.map((t) => t.artist))]
  };
})();

/* ---------- helpers shared by all scripts ---------- */
SW.util = (() => {
  "use strict";
  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

  return {
    esc: (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]),

    time(s) {
      s = Number.isFinite(s) ? Math.max(0, Math.floor(s)) : 0;
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    },

    // plural(5, ["трек", "трека", "треков"]) -> "треков"
    plural(n, forms) {
      const a = Math.abs(n) % 100, b = a % 10;
      if (a > 10 && a < 20) return forms[2];
      if (b > 1 && b < 5) return forms[1];
      if (b === 1) return forms[0];
      return forms[2];
    },

    count(n, forms) { return `${n} ${SW.util.plural(n, forms)}`; },   // safe to destructure

    plays(n) {
      if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace(".", ",")} млн`;
      if (n >= 1e3) return `${Math.round(n / 1e3)} тыс.`;
      return String(n);
    },

    totalMinutes(ids) {
      const sec = ids.reduce((sum, id) => sum + (SW.data.track(id)?.dur || 0), 0);
      return `${Math.max(1, Math.round(sec / 60))} мин`;
    },

    emit(name, detail) { document.dispatchEvent(new CustomEvent(name, { detail })); },

    norm: (s) => String(s).toLowerCase().replace(/ё/g, "е").trim()
  };
})();
