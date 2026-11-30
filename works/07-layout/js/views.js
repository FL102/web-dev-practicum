/* SoundWave — hash router and page templates.
   "#/" is the static home page from index.html; every other "#/..." route
   is rendered into #view-page. Plain anchors like "#main" keep working. */

SW.views = (() => {
  "use strict";

  const { esc, time, count, plays, totalMinutes, norm } = SW.util;
  const data = SW.data;
  const store = SW.store;
  const TRACKS = ["трек", "трека", "треков"];

  const homeEl = document.getElementById("view-home");
  const pageEl = document.getElementById("view-page");
  let route = { name: "home", arg: "" };
  let lastSearch = [];

  /* ---------------- lists: key -> track ids ---------------- */

  function resolve(key) {
    const [type, ...rest] = String(key).split(":");
    const arg = rest.join(":");
    switch (type) {
      case "recs": return [0, 1, 2, 3];
      case "playlist": return (data.playlist(arg) || store.playlist(arg) || { tracks: [] }).tracks.slice();
      case "album": return (data.album(arg) || { tracks: [] }).tracks.slice();
      case "liked": return store.liked();
      case "charts": return chartIds();
      case "genre": return data.tracks.filter((t) => t.genre === arg).map((t) => t.id);
      case "artist": return data.tracks.filter((t) => t.artist === arg).sort((a, b) => b.plays - a.plays).map((t) => t.id);
      case "search": return lastSearch.slice();
      case "single": return [Number(arg)];
      default: return [];
    }
  }

  const chartIds = () => data.tracks.slice().sort((a, b) => b.plays - a.plays).map((t) => t.id);

  /* ---------------- small templates ---------------- */

  const icon = (name, cls = "icon") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

  function row(id, i, key, opts = {}) {
    const t = data.track(id);
    const al = data.album(t.album);
    const liked = store.isLiked(id);
    return `
      <li class="row" data-id="${id}">
        <span class="row__num"><span class="row__index">${opts.rank ?? i + 1}</span><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span></span>
        <button type="button" class="row__main" data-action="play" data-id="${id}" data-key="${esc(key)}">
          <img class="row__cover" src="${t.cover}" alt="" width="200" height="200" loading="lazy">
          <span class="row__info"><span class="row__title">${esc(t.title)}</span><span class="row__artist">${esc(t.artist)}</span></span>
        </button>
        <a class="row__album" href="#/album/${al.id}">${esc(al.title)}</a>
        <span class="row__extra">${opts.trend ?? ""}</span>
        <span class="row__time">${time(t.dur)}</span>
        <button type="button" class="icon-btn like" data-action="like" data-id="${id}" aria-pressed="${liked}" aria-label="${liked ? "Убрать из любимых" : "В любимые"}: ${esc(t.title)}">${icon("heart")}</button>
        ${opts.removable
          ? `<button type="button" class="icon-btn" data-action="remove-from-playlist" data-id="${id}" data-playlist="${esc(opts.removable)}" aria-label="Убрать из плейлиста: ${esc(t.title)}">${icon("close")}</button>`
          : `<button type="button" class="icon-btn" data-action="menu" data-id="${id}" data-key="${esc(key)}" aria-label="Действия с треком ${esc(t.title)}" aria-haspopup="menu">${icon("more")}</button>`}
      </li>`;
  }

  const rows = (ids, key, opts = {}) =>
    `<ol class="rows">${ids.map((id, i) => row(id, i, key, typeof opts === "function" ? opts(id, i) : opts)).join("")}</ol>`;

  function head({ kind, title, cover, art, sub = "", meta = "", key, ids, extra = "" }) {
    const visual = cover
      ? `<img src="${cover}" alt="" width="600" height="600">`
      : `<div class="detail__art" style="--from:${art.from};--to:${art.to}">${art.content}</div>`;
    return `
      <header class="detail">
        <div class="detail__cover">${visual}</div>
        <div class="detail__info">
          <p class="detail__kind">${kind}</p>
          <h1 class="detail__title" tabindex="-1">${esc(title)}</h1>
          ${sub ? `<p class="detail__sub">${sub}</p>` : ""}
          ${meta ? `<p class="detail__meta">${meta}</p>` : ""}
          <div class="detail__actions">
            <button type="button" class="btn btn--primary" data-action="play-list" data-key="${esc(key)}" ${ids.length ? "" : "disabled"}>${icon("play")}<span>Слушать</span></button>
            <button type="button" class="btn btn--ghost" data-action="shuffle-list" data-key="${esc(key)}" ${ids.length > 1 ? "" : "disabled"}>${icon("shuffle")}<span>Перемешать</span></button>
            ${extra}
          </div>
        </div>
      </header>`;
  }

  function albumCard(al) {
    return `
      <li class="album">
        <div class="album__cover">
          <img src="${al.cover}" alt="" width="600" height="600" loading="lazy">
          ${al.isNew ? '<span class="album__badge">Новинка</span>' : ""}
          <button type="button" class="album__play" data-action="play-list" data-key="album:${al.id}" aria-label="Слушать: ${esc(al.title)}">${icon("play")}</button>
        </div>
        <h3 class="album__title"><a href="#/album/${al.id}">${esc(al.title)}</a></h3>
        <p class="album__artist">${esc(al.artist)}</p>
        <p class="album__meta">${al.type}, ${al.year}</p>
      </li>`;
  }

  function playlistCard(p, own = false) {
    const n = p.tracks.length;
    const cover = p.cover || (n ? data.track(p.tracks[0]).cover : null);
    return `
      <li class="pl-card">
        ${cover ? `<img src="${cover}" alt="" width="600" height="600" loading="lazy">`
                : `<span class="pl-card__empty">${icon("music")}</span>`}
        <h3 class="pl-card__title"><a href="#/playlist/${esc(p.id)}">${esc(p.title)}</a></h3>
        <p class="pl-card__meta">${own ? "Мой плейлист, " : ""}${count(n, TRACKS)}</p>
      </li>`;
  }

  function genreTile(g) {
    const n = resolve(`genre:${g.id}`).length;
    return `<li><a class="genre" href="#/genre/${g.id}" style="--from:${g.from};--to:${g.to}"><span class="genre__title">${g.title}</span><span class="genre__meta">${count(n, TRACKS)}</span></a></li>`;
  }

  const section = (title, body, more = "") => `
    <section class="section">
      <div class="section__head"><h2 class="section__title">${title}</h2>${more}</div>
      ${body}
    </section>`;

  const empty = (title, text, action = "") => `
    <div class="empty">
      <span class="empty__icon">${icon("music")}</span>
      <p class="empty__title">${title}</p>
      <p class="empty__text">${text}</p>
      ${action}
    </div>`;

  const backLink = `<a class="back" href="#/" data-action="back">${icon("arrow-left")}<span>Назад</span></a>`;

  /* ---------------- pages ---------------- */

  const pages = {
    playlist(id) {
      const builtin = data.playlist(id);
      const own = store.playlist(id);
      const p = builtin || own;
      if (!p) return notFound();
      const key = `playlist:${id}`;
      const ids = p.tracks;
      const cover = builtin ? p.cover : (ids.length ? data.track(ids[0]).cover : null);
      const extra = own ? `
        <button type="button" class="icon-btn icon-btn--outline" data-action="rename-playlist" data-playlist="${esc(id)}" aria-label="Переименовать плейлист" title="Переименовать">${icon("edit")}</button>
        <button type="button" class="icon-btn icon-btn--outline" data-action="delete-playlist" data-playlist="${esc(id)}" aria-label="Удалить плейлист" title="Удалить">${icon("trash")}</button>` : "";
      return {
        title: p.title,
        html: head({
          kind: own ? "Мой плейлист" : "Плейлист",
          title: p.title,
          cover,
          art: { from: "#4C1D95", to: "#C04BFF", content: icon("music", "icon icon--xl") },
          sub: builtin ? esc(p.desc) : "Ваш плейлист",
          meta: `${count(ids.length, TRACKS)}, ${totalMinutes(ids)}`,
          key, ids, extra
        }) + (ids.length
          ? rows(ids, key, own ? { removable: id } : {})
          : empty("В плейлисте пока пусто", "Откройте меню «⋯» у любого трека и выберите «Добавить в плейлист».",
              '<a class="btn btn--ghost" href="#/charts">Открыть чарт</a>'))
      };
    },

    album(id) {
      const al = data.album(id);
      if (!al) return notFound();
      const key = `album:${id}`;
      const others = data.albums.filter((a) => a.id !== id);
      return {
        title: `${al.title} — ${al.artist}`,
        html: head({
          kind: al.type, title: al.title, cover: al.cover,
          sub: `<a href="#/artist/${encodeURIComponent(al.artist)}">${esc(al.artist)}</a>`,
          meta: `${al.year}, ${count(al.tracks.length, TRACKS)}, ${totalMinutes(al.tracks)}`,
          key, ids: al.tracks
        }) + rows(al.tracks, key) +
          section("Другие релизы", `<ul class="albums">${others.map(albumCard).join("")}</ul>`)
      };
    },

    artist(name) {
      const ids = resolve(`artist:${name}`);
      if (!ids.length) return notFound();
      const releases = data.albums.filter((a) => a.artist === name);
      const listeners = ids.reduce((s, id) => s + data.track(id).plays, 0);
      return {
        title: name,
        html: head({
          kind: "Исполнитель", title: name,
          art: { from: "#3B1A79", to: "#C04BFF", content: `<span class="detail__initial">${esc(name.charAt(0))}</span>` },
          meta: `${plays(listeners)} прослушиваний`,
          key: `artist:${name}`, ids
        }) + section("Популярные треки", rows(ids, `artist:${name}`)) +
          section("Релизы", `<ul class="albums">${releases.map(albumCard).join("")}</ul>`)
      };
    },

    liked() {
      const ids = store.liked();
      return {
        title: "Любимые треки",
        html: head({
          kind: "Коллекция", title: "Любимые треки",
          art: { from: "#5B2BC4", to: "#C04BFF", content: icon("heart", "icon icon--xl icon--fill") },
          meta: ids.length ? `${count(ids.length, TRACKS)}, ${totalMinutes(ids)}` : "",
          key: "liked", ids
        }) + (ids.length ? rows(ids, "liked")
          : empty("Здесь будут треки, которые вам понравились", "Нажмите на сердечко рядом с треком, и он появится в этом списке.",
              '<a class="btn btn--ghost" href="#/">На главную</a>'))
      };
    },

    charts() {
      const ids = chartIds();
      return {
        title: "Топ-чарты",
        html: head({
          kind: "Чарт недели", title: "Топ SoundWave",
          art: { from: "#7C2D12", to: "#C04BFF", content: icon("chart", "icon icon--xl") },
          sub: "Самые популярные треки по числу прослушиваний",
          meta: count(ids.length, TRACKS), key: "charts", ids
        }) + rows(ids, "charts", (id, i) => {
          const diff = data.track(id).prevRank - (i + 1);
          const trend = diff > 0 ? `<span class="trend trend--up" title="Поднялся на ${diff}">${icon("up")}${diff}</span>`
            : diff < 0 ? `<span class="trend trend--down" title="Опустился на ${-diff}">${icon("down")}${-diff}</span>`
            : '<span class="trend" title="Без изменений">—</span>';
          return { rank: i + 1, trend: `${trend}<span class="row__plays">${plays(data.track(id).plays)}</span>` };
        })
      };
    },

    releases() {
      return {
        title: "Новинки",
        html: `<header class="page-head"><h1 class="detail__title" tabindex="-1">Новинки</h1><p class="detail__sub">Свежие альбомы и EP за последний месяц</p></header>` +
          `<ul class="albums">${data.albums.map(albumCard).join("")}</ul>`
      };
    },

    genres() {
      return {
        title: "Жанры",
        html: `<header class="page-head"><h1 class="detail__title" tabindex="-1">Жанры</h1><p class="detail__sub">Выберите настроение</p></header>` +
          `<ul class="genres">${data.genres.map(genreTile).join("")}</ul>`
      };
    },

    genre(id) {
      const g = data.genre(id);
      if (!g) return notFound();
      const ids = resolve(`genre:${id}`);
      return {
        title: g.title,
        html: head({
          kind: "Жанр", title: g.title,
          art: { from: g.from, to: g.to, content: icon("grid", "icon icon--xl") },
          meta: count(ids.length, TRACKS), key: `genre:${id}`, ids
        }) + rows(ids, `genre:${id}`) +
          section("Другие жанры", `<ul class="genres genres--small">${data.genres.filter((x) => x.id !== id).map(genreTile).join("")}</ul>`)
      };
    },

    collection() {
      const own = store.playlists();
      const liked = store.liked();
      const createTile = `
        <li class="pl-card pl-card--create">
          <button type="button" class="pl-card__create" data-action="create-playlist">${icon("plus")}<span>Новый плейлист</span></button>
        </li>`;
      const likedTile = `
        <li class="pl-card pl-card--liked">
          <span class="pl-card__empty pl-card__empty--liked">${icon("heart", "icon icon--fill")}</span>
          <h3 class="pl-card__title"><a href="#/liked">Любимые треки</a></h3>
          <p class="pl-card__meta">${count(liked.length, TRACKS)}</p>
        </li>`;
      return {
        title: "Моя коллекция",
        html: `<header class="page-head"><h1 class="detail__title" tabindex="-1">Моя коллекция</h1></header>` +
          section("Мои плейлисты", `<ul class="playlists playlists--auto">${likedTile}${own.map((p) => playlistCard(p, true)).join("")}${createTile}</ul>`) +
          section("Подборки SoundWave", `<ul class="playlists playlists--auto">${data.playlists.map((p) => playlistCard(p)).join("")}</ul>`) +
          section("Альбомы", `<ul class="albums">${data.albums.map(albumCard).join("")}</ul>`)
      };
    },

    podcasts() {
      return {
        title: "Подкасты",
        html: `<header class="page-head"><h1 class="detail__title" tabindex="-1">Подкасты</h1><p class="detail__sub">Разговоры о музыке и о том, как она делается</p></header>` +
          `<ul class="podcasts">${data.podcasts.map((p) => `
            <li class="podcast">
              <img src="${p.cover}" alt="" width="200" height="200" loading="lazy">
              <div class="podcast__body">
                <h2 class="podcast__title">${esc(p.title)}</h2>
                <p class="podcast__author">${esc(p.author)}</p>
                <p class="podcast__desc">${esc(p.desc)}</p>
                <p class="podcast__soon">Первые выпуски появятся позже</p>
              </div>
            </li>`).join("")}</ul>`
      };
    },

    search(q) {
      const query = norm(q);
      const field = document.getElementById("q");
      if (field && norm(field.value) !== query) field.value = q;

      if (!query) {
        const chips = ["Luna Vista", "Лаунж", "Neon", "Моменты", "Эмбиент"];
        return {
          title: "Поиск",
          html: `<header class="page-head"><h1 class="detail__title" tabindex="-1">Поиск</h1><p class="detail__sub">Ищите по названию трека, альбома, исполнителю или жанру</p></header>` +
            `<div class="chips">${chips.map((c) => `<button type="button" class="chip" data-action="search" data-q="${esc(c)}">${esc(c)}</button>`).join("")}</div>` +
            section("Жанры", `<ul class="genres">${data.genres.map(genreTile).join("")}</ul>`)
        };
      }

      const has = (s) => norm(s).includes(query);
      lastSearch = data.tracks.filter((t) =>
        has(t.title) || has(t.artist) || has(data.album(t.album).title) || has(data.genre(t.genre).title)
      ).map((t) => t.id);
      const albums = data.albums.filter((a) => has(a.title) || has(a.artist));
      const lists = [...data.playlists, ...store.playlists()].filter((p) => has(p.title));
      const artists = data.artists().filter(has);
      const total = lastSearch.length + albums.length + lists.length + artists.length;

      let html = `<header class="page-head"><h1 class="detail__title" tabindex="-1">Результаты: «${esc(q.trim())}»</h1><p class="detail__sub">${total ? `Найдено: ${total}` : ""}</p></header>`;
      if (!total) {
        html += empty("Ничего не нашлось", "Проверьте написание или попробуйте искать по имени исполнителя.");
      }
      if (artists.length) {
        html += section("Исполнители", `<div class="chips">${artists.map((a) => `<a class="chip chip--artist" href="#/artist/${encodeURIComponent(a)}"><span class="chip__avatar">${esc(a.charAt(0))}</span>${esc(a)}</a>`).join("")}</div>`);
      }
      if (lastSearch.length) html += section("Треки", rows(lastSearch, "search"));
      if (albums.length) html += section("Альбомы", `<ul class="albums">${albums.map(albumCard).join("")}</ul>`);
      if (lists.length) html += section("Плейлисты", `<ul class="playlists playlists--auto">${lists.map((p) => playlistCard(p, !!store.playlist(p.id))).join("")}</ul>`);
      return { title: `Поиск: ${q.trim()}`, html };
    }
  };

  function notFound() {
    return {
      title: "Страница не найдена",
      html: empty("Такой страницы нет", "Возможно, плейлист был удалён или ссылка устарела.", '<a class="btn btn--primary" href="#/">На главную</a>')
    };
  }

  /* ---------------- router ---------------- */

  const NAV_FOR = {
    home: "home", podcasts: "podcasts", genres: "genres", genre: "genres",
    releases: "releases", album: "releases", charts: "charts", artist: "charts",
    collection: "collection", playlist: "collection", liked: "collection", search: "search"
  };

  function parse(hash) {
    const parts = hash.replace(/^#\/?/, "").split("/");
    return { name: parts[0] || "home", arg: decodeURIComponent(parts.slice(1).join("/")) };
  }

  function render({ keepScroll = false, focus = true } = {}) {
    const isHome = route.name === "home";
    homeEl.hidden = !isHome;
    pageEl.hidden = isHome;

    let title = "Главная";
    if (!isHome) {
      const page = pages[route.name] ? pages[route.name](route.arg) : notFound();
      title = page.title;
      const y = window.scrollY;
      pageEl.innerHTML = (route.name === "search" ? "" : backLink) + page.html;
      if (keepScroll) window.scrollTo(0, y);
    }
    document.title = `${title} — SoundWave`;

    // leaving the search page clears the field
    const field = document.getElementById("q");
    if (route.name !== "search" && field && document.activeElement !== field) field.value = "";

    const navKey = NAV_FOR[route.name] || "";
    document.querySelectorAll(".nav-item").forEach((a) => {
      const on = a.dataset.nav === navKey;
      a.classList.toggle("is-active", on);
      on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    });

    if (!keepScroll) {
      window.scrollTo(0, 0);
      if (focus && !isHome && route.name !== "search") pageEl.querySelector(".detail__title")?.focus({ preventScroll: true });
    }
    SW.util.emit("sw:view", { route });
  }

  function onHashChange() {
    const h = location.hash;
    if (h && !h.startsWith("#/")) return;          // ordinary in-page anchor
    route = parse(h);
    render();
  }

  // live search: typing updates the route without piling up history entries
  function search(q) {
    const hash = `#/search/${encodeURIComponent(q)}`;
    if (route.name === "search") {
      history.replaceState(null, "", hash);
      route = { name: "search", arg: q };
      render({ focus: false });
    } else {
      location.hash = hash;
    }
  }

  // re-render the open page when the data it shows has changed
  document.addEventListener("sw:store", (e) => {
    const { type } = e.detail;
    const n = route.name;
    if ((type === "like" && n === "liked") ||
        (type === "like" && n === "collection") ||
        (type === "playlists" && (n === "playlist" || n === "collection" || n === "search"))) {
      render({ keepScroll: true });
    }
  });

  window.addEventListener("hashchange", onHashChange);

  return {
    init: onHashChange,
    resolve,
    search,
    route: () => route,
    rerender: () => render({ keepScroll: true })
  };
})();
