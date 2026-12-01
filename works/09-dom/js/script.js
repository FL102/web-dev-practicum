/* Pizza builder: reference data, state, DOM rendering and validation.
   Plain script (no modules) so the page works from file:// without a server. */
(function () {
  'use strict';

  /* ---------- Reference data ---------- */
  const SIZES = [
    { id: 's25', cm: 25, name: 'Маленькая', slices: 4, price: 390, weight: 330, kcal: 720, k: 0.75 },
    { id: 's30', cm: 30, name: 'Средняя', slices: 6, price: 520, weight: 480, kcal: 1040, k: 1 },
    { id: 's35', cm: 35, name: 'Большая', slices: 8, price: 650, weight: 650, kcal: 1410, k: 1.3 }
  ];

  const BASES = [
    { id: 'thin', name: 'Тонкое', on: 'на тонком тесте', meta: 'Хрустит, края почти нет', surcharge: 0, weightK: 0.85, crust: 8, color: '#E9B872' },
    { id: 'classic', name: 'Традиционное', on: 'на традиционном тесте', meta: 'Пышный борт, мягкая середина', surcharge: 40, weightK: 1, crust: 16, color: '#DDA25E' },
    { id: 'whole', name: 'Цельнозерновое', on: 'на цельнозерновом тесте', meta: 'Мука грубого помола, ореховый вкус', surcharge: 70, weightK: 1.05, crust: 13, color: '#A8723F' }
  ];

  // with = instrumental case for the description ("пицца с ...")
  const INGREDIENTS = [
    { id: 'mozzarella', name: 'Моцарелла', with: 'моцареллой', group: 'cheese', price: 90, weight: 60, kcal: 170, color: '#FFF1CF' },
    { id: 'parmesan', name: 'Пармезан', with: 'пармезаном', group: 'cheese', price: 110, weight: 25, kcal: 100, color: '#F1DC9B' },
    { id: 'pepperoni', name: 'Пепперони', with: 'пепперони', group: 'meat', price: 120, weight: 50, kcal: 245, color: '#B8321F' },
    { id: 'bacon', name: 'Бекон', with: 'беконом', group: 'meat', price: 130, weight: 45, kcal: 230, color: '#D9867A' },
    { id: 'chicken', name: 'Курица', with: 'курицей', group: 'meat', price: 110, weight: 60, kcal: 110, color: '#E6C08E' },
    { id: 'mushroom', name: 'Шампиньоны', with: 'шампиньонами', group: 'veg', price: 80, weight: 50, kcal: 15, color: '#E7D8BF' },
    { id: 'tomato', name: 'Томаты черри', with: 'томатами черри', group: 'veg', price: 70, weight: 50, kcal: 10, color: '#E2402A' },
    { id: 'olive', name: 'Маслины', with: 'маслинами', group: 'veg', price: 70, weight: 30, kcal: 50, color: '#2B2622' },
    { id: 'jalapeno', name: 'Халапеньо', with: 'халапеньо', group: 'veg', price: 60, weight: 25, kcal: 8, color: '#4E9A35' },
    { id: 'pepper', name: 'Сладкий перец', with: 'сладким перцем', group: 'veg', price: 60, weight: 40, kcal: 11, color: '#F0A21C' },
    { id: 'pineapple', name: 'Ананас', with: 'ананасом', group: 'veg', price: 80, weight: 50, kcal: 25, color: '#F5CF4A' },
    { id: 'basil', name: 'Базилик', with: 'базиликом', group: 'veg', price: 40, weight: 5, kcal: 1, color: '#2F7D32' }
  ];

  const PROMOS = { PECH10: { percent: 10, label: 'Скидка 10%' }, STUDENT: { percent: 15, label: 'Скидка 15%' } };
  const MAX_TOPPINGS = 8;
  const MAX_QTY = 10;
  const STORAGE_KEY = 'pech9-builder';

  /* ---------- State ---------- */
  const state = {
    size: 's30',          // exactly one size id
    base: null,           // exactly one base id or null
    toppings: [],         // unique ingredient ids, in the order they were added
    filter: 'all',
    promo: null,          // promo code key or null
    qty: 1,
    presetName: null,     // name of a menu pizza loaded into the builder
    cart: []              // { uid, name, size, base, toppings, title, desc, unit, qty }
  };

  /* ---------- Helpers ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const byId = (list, id) => list.find((item) => item.id === id) || null;
  const rub = (n) => Math.round(n).toLocaleString('ru-RU');

  function plural(n, one, few, many) {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function joinRu(words) {
    if (words.length <= 1) return words.join('');
    return words.slice(0, -1).join(', ') + ' и ' + words[words.length - 1];
  }

  /* ---------- DOM refs ---------- */
  const ui = {
    sizeOptions: $('#sizeOptions'), baseOptions: $('#baseOptions'), toppingList: $('#toppingList'),
    sizeGroup: $('#sizeGroup'), baseGroup: $('#baseGroup'), toppingGroup: $('#toppingGroup'),
    toppingNote: $('#toppingNote'), meterFill: $('#meterFill'), filters: $('#filters'),
    desc: $('#pizzaDesc'), chips: $('#compChips'), billBody: $('#billBody'), total: $('#totalPrice'),
    promoForm: $('#promoForm'), promoInput: $('#promoInput'), promoMsg: $('#promoMsg'),
    qtyMinus: $('#qtyMinus'), qtyPlus: $('#qtyPlus'), qtyValue: $('#qtyValue'),
    add: $('#addToCart'), reset: $('#resetBtn'), notice: $('#notice'),
    hudDiameter: $('#hudDiameter'), hudSlices: $('#hudSlices'), hudPrice: $('#hudPrice'),
    factWeight: $('#factWeight'), factKcal: $('#factKcal'), factCount: $('#factCount'),
    progress: $('#progressBar'), steps: $$('.step'),
    cartList: $('#cartList'), cartEmpty: $('#cartEmpty'), cartTotal: $('#cartTotal'), cartCount: $('#cartCount'),
    checkout: $('#checkoutBtn'), cartNotice: $('#cartNotice'),
    mbarPrice: $('#mbarPrice'), mbarInfo: $('#mbarInfo'), mbarAdd: $('#mbarAdd'),
    scene: $('#scene'), tip: $('#tip'), fallback: $('#fallback'), hint: $('#stageHint')
  };

  /* ---------- Calculations ---------- */
  function calcPrice() { return calcPriceFor(state); }

  // cfg = { size, base, toppings, promo }
  function calcPriceFor(cfg) {
    const size = byId(SIZES, cfg.size);
    const base = byId(BASES, cfg.base);
    if (!size || !base) return null;

    const lines = [
      { key: 'size', label: 'Пицца ' + size.cm + ' см', value: size.price },
      { key: 'base', label: base.name + ' тесто', value: base.surcharge }
    ];
    let subtotal = size.price + base.surcharge;
    // each topping counted once: state.toppings holds unique ids
    cfg.toppings.forEach((id) => {
      const item = byId(INGREDIENTS, id);
      lines.push({ key: id, label: item.name, value: item.price });
      subtotal += item.price;
    });

    let discount = 0;
    if (cfg.promo && PROMOS[cfg.promo]) {
      discount = Math.round(subtotal * PROMOS[cfg.promo].percent / 100);
      lines.push({ key: 'promo', label: PROMOS[cfg.promo].label + ' (' + cfg.promo + ')', value: -discount, discount: true });
    }
    return { lines, subtotal, total: subtotal - discount };
  }

  function calcNutrition() {
    const size = byId(SIZES, state.size);
    const base = byId(BASES, state.base) || byId(BASES, 'classic');
    let weight = size.weight * base.weightK;
    let kcal = size.kcal * base.weightK;
    for (const id of state.toppings) {
      const item = byId(INGREDIENTS, id);
      weight += item.weight * size.k;
      kcal += item.kcal * size.k;
    }
    return { weight: Math.round(weight / 5) * 5, kcal: Math.round(kcal / 10) * 10 };
  }

  function describe() {
    const size = byId(SIZES, state.size);
    const base = byId(BASES, state.base);
    if (!base) return 'Пицца ' + size.cm + ' см. Осталось выбрать тесто.';
    let text = 'Пицца ' + size.cm + ' см ' + base.on;
    if (state.toppings.length === 0) {
      text += ' с томатным соусом, без дополнительных ингредиентов.';
    } else {
      text += ' с томатным соусом, ' + joinRu(state.toppings.map((id) => byId(INGREDIENTS, id).with)) + '.';
    }
    return text;
  }

  /* ---------- Mini pizza drawn as SVG from a configuration ---------- */
  const SVG_NS = 'http://www.w3.org/2000/svg';
  function seeded(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function svgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    return node;
  }

  function pizzaSvg(cfg) {
    const base = byId(BASES, cfg.base) || byId(BASES, 'classic');
    const svg = svgEl('svg', { viewBox: '0 0 100 100', class: 'mini-pizza', 'aria-hidden': 'true' });
    svg.append(svgEl('circle', { cx: 50, cy: 50, r: 48, fill: base.color }));
    svg.append(svgEl('circle', { cx: 50, cy: 50, r: 48 - base.crust / 2.2, fill: '#E9C07A' }));
    svg.append(svgEl('circle', { cx: 50, cy: 50, r: 46 - base.crust / 1.6, fill: '#D23C25' }));
    (cfg.toppings || []).forEach((id) => {
      const item = byId(INGREDIENTS, id);
      if (!item) return;
      const r = seeded(hashStr(id));
      const count = id === 'parmesan' ? 9 : id === 'mozzarella' ? 5 : 6;
      for (let i = 0; i < count; i++) {
        const ang = r() * Math.PI * 2, dist = Math.sqrt(r()) * 30;
        const x = 50 + Math.cos(ang) * dist, y = 50 + Math.sin(ang) * dist, rot = Math.round(r() * 180);
        let shape;
        if (id === 'mozzarella') shape = svgEl('ellipse', { cx: x, cy: y, rx: 7.5, ry: 6, fill: item.color });
        else if (id === 'parmesan') shape = svgEl('rect', { x: x - 2.5, y: y - 1, width: 5, height: 2.2, fill: item.color, transform: 'rotate(' + rot + ' ' + x + ' ' + y + ')' });
        else if (id === 'olive' || id === 'jalapeno') shape = svgEl('circle', { cx: x, cy: y, r: 3, fill: 'none', stroke: item.color, 'stroke-width': 2.2 });
        else if (id === 'basil') shape = svgEl('ellipse', { cx: x, cy: y, rx: 5, ry: 2.6, fill: item.color, transform: 'rotate(' + rot + ' ' + x + ' ' + y + ')' });
        else if (id === 'bacon' || id === 'pepper') shape = svgEl('rect', { x: x - 6, y: y - 1.5, width: 12, height: 3, rx: 1.5, fill: item.color, transform: 'rotate(' + rot + ' ' + x + ' ' + y + ')' });
        else if (id === 'pineapple') shape = svgEl('path', { d: 'M' + x + ' ' + y + 'l6 -2 l-2 6z', fill: item.color });
        else shape = svgEl('circle', { cx: x, cy: y, r: id === 'pepperoni' ? 5.5 : 4.2, fill: item.color });
        svg.append(shape);
      }
    });
    return svg;
  }

  function describeFor(cfg) {
    const size = byId(SIZES, cfg.size);
    const base = byId(BASES, cfg.base);
    const names = cfg.toppings.map((id) => byId(INGREDIENTS, id).name.toLowerCase());
    return size.cm + ' см, ' + base.name.toLowerCase() + ' тесто' + (names.length ? ', ' + names.join(', ') : ', без добавок');
  }

  /* ---------- Build option lists from the reference data ---------- */
  function buildSizeOptions() {
    SIZES.forEach((size) => {
      const label = el('label', 'opt');
      const input = el('input');
      input.type = 'radio'; input.name = 'size'; input.value = size.id;
      const body = el('span', 'opt__body');
      const pic = el('span', 'opt__pic');
      const disc = el('span', 'size-disc');
      const d = Math.round(26 + (size.cm - 25) * 2);
      disc.style.width = d + 'px'; disc.style.height = d + 'px';
      pic.append(disc);
      body.append(pic, el('span', 'opt__name', size.cm + ' см'),
        el('span', 'opt__meta', size.name + ', ' + size.slices + ' ' + plural(size.slices, 'кусок', 'куска', 'кусков')),
        el('span', 'opt__price', rub(size.price) + ' ₽'), el('span', 'opt__check'));
      label.append(input, body);
      ui.sizeOptions.append(label);
    });
  }

  function buildBaseOptions() {
    BASES.forEach((base) => {
      const label = el('label', 'opt');
      const input = el('input');
      input.type = 'radio'; input.name = 'base'; input.value = base.id;
      const body = el('span', 'opt__body');
      const pic = el('span', 'opt__pic');
      const bar = el('span', 'crust-bar');
      bar.style.height = base.crust + 'px';
      bar.style.background = base.color;
      pic.append(bar);
      body.append(pic, el('span', 'opt__name', base.name), el('span', 'opt__meta', base.meta),
        el('span', 'opt__price', base.surcharge ? '+' + base.surcharge + ' ₽' : 'Без доплаты'), el('span', 'opt__check'));
      label.append(input, body);
      ui.baseOptions.append(label);
    });
  }

  function buildToppings() {
    INGREDIENTS.forEach((item) => {
      const card = el('button', 'top-card');
      card.type = 'button';
      card.dataset.id = item.id;
      card.dataset.group = item.group;
      card.setAttribute('aria-pressed', 'false');
      const swatch = el('span', 'top-card__swatch');
      swatch.style.background = 'radial-gradient(circle at 35% 30%, rgba(255,255,255,.45), transparent 45%), ' + item.color;
      const text = el('span');
      const meta = el('span', 'top-card__meta');
      meta.append(el('span', 'top-card__price', '+' + item.price + ' ₽'), document.createTextNode(', ' + item.weight + ' г'));
      text.append(el('span', 'top-card__name', item.name), meta);
      card.append(swatch, text, el('span', 'top-card__mark'));
      ui.toppingList.append(card);
    });
  }

  /* ---------- State changes ---------- */
  function setSize(id) {
    if (!byId(SIZES, id) || state.size === id) return;
    state.size = id;            // replaces the previous one: only one size at a time
    update();
  }

  function setBase(id) {
    if (!byId(BASES, id) || state.base === id) return;
    const first = state.base === null;
    state.base = id;            // replaces the previous one: only one base at a time
    state.presetName = null;
    update();
    if (first) notify('Тесто выбрано. Теперь можно добавить начинку.', 'info');
  }

  function addTopping(id) {
    const item = byId(INGREDIENTS, id);
    if (!item) return false;
    if (!state.base) {
      flagCard(id);
      ui.toppingNote.classList.add('is-error');
      notify('Сначала выберите тесто.', 'error');
      return false;
    }
    if (state.toppings.includes(id)) {   // guard against double counting
      notify(item.name + ' уже в пицце, второй раз не добавляется.', 'error');
      return false;
    }
    if (state.toppings.length >= MAX_TOPPINGS) {
      flagCard(id);
      notify('Можно выбрать не больше ' + MAX_TOPPINGS + ' ингредиентов. Уберите один, чтобы добавить ' + item.name.toLowerCase() + '.', 'error');
      return false;
    }
    state.toppings.push(id);
    state.presetName = null;
    update();
    return true;
  }

  function removeTopping(id) {
    const index = state.toppings.indexOf(id);
    if (index === -1) return false;
    state.toppings.splice(index, 1);
    state.presetName = null;
    hideNotice();
    update();
    return true;
  }

  function toggleTopping(id) {
    if (state.toppings.includes(id)) removeTopping(id);
    else if (addTopping(id)) hideNotice();
  }

  function flagCard(id) {
    const card = $('.top-card[data-id="' + id + '"]');
    if (!card) return;
    card.classList.remove('is-error');
    void card.offsetWidth; // restart the shake animation
    card.classList.add('is-error');
    setTimeout(() => card.classList.remove('is-error'), 900);
  }

  function setFilter(filter) {
    state.filter = filter;
    $$('.chip', ui.filters).forEach((chip) => {
      const on = chip.dataset.filter === filter;
      chip.classList.toggle('is-active', on);
      chip.setAttribute('aria-pressed', String(on));
    });
    $$('.top-card', ui.toppingList).forEach((card) => {
      const show = filter === 'all' || card.dataset.group === filter;
      const wasHidden = card.classList.contains('is-hidden');
      card.classList.toggle('is-hidden', !show);
      card.classList.remove('is-enter');
      if (show && wasHidden) { void card.offsetWidth; card.classList.add('is-enter'); }
    });
  }

  /* ---------- Rendering ---------- */
  let lastTotal = null;
  let lastBillKeys = [];

  function update() {
    const size = byId(SIZES, state.size);
    const price = calcPrice();
    const nutrition = calcNutrition();
    const ready = price !== null;

    // radios mirror state
    $$('input[name="size"]').forEach((r) => { r.checked = r.value === state.size; });
    $$('input[name="base"]').forEach((r) => { r.checked = r.value === state.base; });

    // topping cards: active / disabled
    const full = state.toppings.length >= MAX_TOPPINGS;
    $$('.top-card', ui.toppingList).forEach((card) => {
      const on = state.toppings.includes(card.dataset.id);
      card.classList.toggle('is-active', on);
      card.setAttribute('aria-pressed', String(on));
      card.disabled = !state.base;
      card.title = full && !on ? 'Достигнут предел в ' + MAX_TOPPINGS + ' ингредиентов' : '';
    });

    ui.toppingNote.classList.remove('is-error');
    if (!state.base) ui.toppingNote.textContent = 'Сначала выберите тесто, после этого можно добавлять начинку.';
    else if (full) ui.toppingNote.textContent = 'Выбрано ' + MAX_TOPPINGS + ' из ' + MAX_TOPPINGS + '. Чтобы добавить другой ингредиент, уберите один из выбранных.';
    else ui.toppingNote.textContent = 'Выбрано ' + state.toppings.length + ' из ' + MAX_TOPPINGS + '. Каждый ингредиент добавляется один раз.';
    ui.meterFill.style.width = (state.toppings.length / MAX_TOPPINGS * 100) + '%';
    ui.meterFill.classList.toggle('is-full', full);

    ui.sizeGroup.classList.toggle('is-done', !!state.size);
    ui.baseGroup.classList.toggle('is-done', !!state.base);
    ui.toppingGroup.classList.toggle('is-done', state.toppings.length > 0);
    ui.toppingGroup.classList.toggle('is-locked', !state.base);

    // description and composition chips
    ui.desc.textContent = describe();
    renderChips();
    renderBill(price);

    // totals
    const total = ready ? price.total * state.qty : 0;
    ui.total.textContent = ready ? rub(price.total) : 'от ' + rub(size.price);
    ui.hudPrice.textContent = ready ? rub(price.total) : 'от ' + rub(size.price);
    ui.mbarPrice.textContent = ready ? rub(total) : 'от ' + rub(size.price);
    ui.mbarInfo.textContent = ready ? (state.qty > 1 ? state.qty + ' шт.' : size.cm + ' см, ' + state.toppings.length + ' ' + plural(state.toppings.length, 'ингредиент', 'ингредиента', 'ингредиентов')) : 'выберите тесто';
    if (ready && lastTotal !== null && lastTotal !== price.total) {
      ui.hudPrice.classList.remove('is-tick'); void ui.hudPrice.offsetWidth; ui.hudPrice.classList.add('is-tick');
    }
    lastTotal = ready ? price.total : null;

    ui.add.disabled = !ready;
    ui.mbarAdd.disabled = !ready;
    ui.add.textContent = ready && state.qty > 1 ? 'В корзину за ' + rub(total) + ' ₽' : 'Добавить в корзину';
    ui.qtyValue.textContent = state.qty;
    ui.qtyMinus.disabled = state.qty <= 1;
    ui.qtyPlus.disabled = state.qty >= MAX_QTY;

    // HUD facts
    ui.hudDiameter.textContent = size.cm;
    ui.hudSlices.textContent = size.slices + ' ' + plural(size.slices, 'кусок', 'куска', 'кусков');
    ui.factWeight.textContent = rub(nutrition.weight);
    ui.factKcal.textContent = rub(nutrition.kcal);
    ui.factCount.textContent = state.toppings.length;

    renderProgress();
    if (scene3d) scene3d.update({ size: size.cm, base: state.base, toppings: state.toppings.slice() });
    save();
  }

  function renderChips() {
    const current = $$('.comp-chip', ui.chips);
    // remove chips for ingredients that left the pizza
    current.forEach((chip) => {
      if (!state.toppings.includes(chip.dataset.id) && !chip.classList.contains('is-leaving')) {
        chip.classList.add('is-leaving');
        chip.addEventListener('animationend', () => chip.remove(), { once: true });
      }
    });
    // add chips for new ones
    state.toppings.forEach((id) => {
      if ($('.comp-chip[data-id="' + id + '"]:not(.is-leaving)', ui.chips)) return;
      const item = byId(INGREDIENTS, id);
      const chip = el('span', 'comp-chip');
      chip.dataset.id = id;
      const dot = el('i');
      dot.style.background = item.color;
      const del = el('button', '', '×');
      del.type = 'button';
      del.setAttribute('aria-label', 'Убрать ' + item.name.toLowerCase());
      del.dataset.remove = id;
      chip.append(dot, document.createTextNode(item.name), del);
      ui.chips.append(chip);
    });
  }

  function renderBill(price) {
    ui.billBody.textContent = '';
    if (!price) {
      const tr = el('tr');
      const th = el('th', '', 'Выберите тесто, чтобы увидеть расчёт');
      th.colSpan = 2;
      tr.append(th);
      ui.billBody.append(tr);
      lastBillKeys = [];
      return;
    }
    const keys = [];
    for (const line of price.lines) {
      const tr = el('tr');
      if (line.discount) tr.classList.add('is-discount');
      if (lastBillKeys.length && !lastBillKeys.includes(line.key)) tr.classList.add('is-new');
      const th = el('th', '', line.label);
      th.scope = 'row';
      const sign = line.value < 0 ? '−' : (line.key === 'size' ? '' : '+');
      tr.append(th, el('td', '', sign + rub(Math.abs(line.value)) + ' ₽'));
      ui.billBody.append(tr);
      keys.push(line.key);
    }
    lastBillKeys = keys;
  }

  function renderProgress() {
    const done = { size: !!state.size, base: !!state.base, toppings: state.toppings.length > 0 };
    let current = null;
    ui.steps.forEach((step) => {
      const key = step.dataset.step;
      step.classList.toggle('is-done', done[key]);
      const isCurrent = !done[key] && current === null;
      if (isCurrent) current = key;
      step.classList.toggle('is-current', isCurrent);
    });
    const count = Object.values(done).filter(Boolean).length;
    ui.progress.style.width = (count / 3 * 100) + '%';
  }

  /* ---------- Messages ---------- */
  let noticeTimer = null;
  function notify(text, type) {
    ui.notice.hidden = false;
    ui.notice.className = 'notice is-' + type;
    ui.notice.textContent = text;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(hideNotice, type === 'error' ? 5000 : 3500);
  }
  function hideNotice() { ui.notice.hidden = true; }

  /* ---------- Promo code ---------- */
  function applyPromo(raw) {
    const code = raw.trim().toUpperCase();
    ui.promoInput.classList.remove('is-error', 'is-ok');
    ui.promoMsg.className = 'field-msg';

    if (code === '') {
      if (state.promo) { state.promo = null; update(); }
      return promoMessage('Введите промокод.', 'error');
    }
    if (!/^[A-Z0-9]{4,12}$/.test(code)) {
      return promoMessage('Код состоит из 4–12 латинских букв и цифр, без пробелов.', 'error');
    }
    if (!PROMOS[code]) {
      return promoMessage('Код ' + code + ' не найден. Проверьте написание.', 'error');
    }
    if (!state.base) {
      return promoMessage('Сначала выберите тесто, потом примените код.', 'error');
    }
    state.promo = code;
    ui.promoInput.value = code;
    update();
    promoMessage(PROMOS[code].label + ' применена.', 'ok');
  }

  function promoMessage(text, type) {
    ui.promoMsg.textContent = text;
    ui.promoMsg.classList.add('is-' + type);
    ui.promoInput.classList.add('is-' + type);
    if (type === 'error') ui.promoInput.setAttribute('aria-invalid', 'true');
    else ui.promoInput.removeAttribute('aria-invalid');
  }

  /* ---------- Cart ---------- */
  function addToCart() {
    const price = calcPrice();
    if (!price) {
      notify('Выберите размер и тесто, чтобы добавить пиццу в корзину.', 'error');
      return;
    }
    addConfigToCart({ size: state.size, base: state.base, toppings: state.toppings.slice(), promo: state.promo }, state.qty, state.presetName);
    notify('Пицца добавлена в корзину: ' + state.qty + ' шт. на ' + rub(price.total * state.qty) + ' ₽.', 'success');
    if (scene3d) scene3d.celebrate();
  }

  // used by the builder and by the menu
  function addConfigToCart(cfg, qty, name) {
    const price = calcPriceFor(cfg);
    if (!price) return null;
    const size = byId(SIZES, cfg.size);
    const base = byId(BASES, cfg.base);
    const names = cfg.toppings.map((id) => byId(INGREDIENTS, id).name.toLowerCase());
    const item = {
      uid: Date.now() + Math.random().toString(16).slice(2, 6),
      name: name || null,
      size: cfg.size, base: cfg.base, toppings: cfg.toppings.slice(),
      title: (name ? name + ', ' : 'Пицца ') + size.cm + ' см, ' + base.name.toLowerCase() + ' тесто',
      desc: names.length ? names.join(', ') : 'без дополнительных ингредиентов',
      unit: price.total,
      qty: qty
    };
    state.cart.push(item);
    renderCart(true);
    ui.cartCount.classList.remove('is-bump'); void ui.cartCount.offsetWidth; ui.cartCount.classList.add('is-bump');
    ui.cartNotice.hidden = true;
    return item;
  }

  function removeFromCart(uid, node) {
    state.cart = state.cart.filter((item) => item.uid !== uid);
    node.style.animation = '';
    node.classList.add('is-leaving');
    node.addEventListener('animationend', () => { node.remove(); renderCart(false); }, { once: true });
    updateCartTotals();
    save();
  }

  function renderCart(animateLast) {
    ui.cartList.textContent = '';
    state.cart.forEach((item, i) => {
      const li = el('li', 'cart-item');
      if (item.done) li.classList.add('is-done');
      if (!animateLast || i < state.cart.length - 1) li.style.animation = 'none';
      li.dataset.uid = item.uid;
      const pic = el('span', 'cart-item__pic');
      pic.append(pizzaSvg({ base: item.base, toppings: item.toppings || [] }));
      const text = el('div');
      text.append(el('p', 'cart-item__title', item.title), el('p', 'cart-item__desc', item.desc + '. ' + item.qty + ' шт. по ' + rub(item.unit) + ' ₽'));
      const del = el('button', 'cart-item__del', '×');
      del.type = 'button';
      del.setAttribute('aria-label', 'Удалить из корзины: ' + item.title);
      del.dataset.uid = item.uid;
      del.disabled = item.done;
      li.append(pic, text, el('p', 'cart-item__price', rub(item.unit * item.qty) + ' ₽'), del);
      ui.cartList.append(li);
    });
    updateCartTotals();
    save();
  }

  function updateCartTotals() {
    const open = state.cart.filter((item) => !item.done);
    const sum = open.reduce((acc, item) => acc + item.unit * item.qty, 0);
    const count = open.reduce((acc, item) => acc + item.qty, 0);
    ui.cartTotal.textContent = rub(sum);
    ui.cartCount.textContent = count;
    ui.cartEmpty.hidden = state.cart.length > 0;
    ui.checkout.disabled = open.length === 0;
  }

  function checkout() {
    const open = state.cart.filter((item) => !item.done);
    if (open.length === 0) return;
    // the order form lives in sections.js; without it the old local confirmation is used
    if (window.pizzaSections) { window.pizzaSections.openCheckout(); return; }
    const sum = open.reduce((acc, item) => acc + item.unit * item.qty, 0);
    open.forEach((item) => { item.done = true; });
    renderCart(false);
    ui.cartNotice.hidden = false;
    ui.cartNotice.className = 'notice is-success';
    ui.cartNotice.textContent = 'Заказ на ' + rub(sum) + ' ₽ собран. Это учебная страница, поэтому заказ никуда не отправлен.';
  }

  function cartSum() {
    return state.cart.filter((item) => !item.done).reduce((acc, item) => acc + item.unit * item.qty, 0);
  }
  function takeCart() {           // hand the cart over to a new order
    const items = state.cart.filter((item) => !item.done).map((item) => Object.assign({}, item));
    state.cart = [];
    renderCart(false);
    return items;
  }
  function showCartNotice(text) {
    ui.cartNotice.hidden = false;
    ui.cartNotice.className = 'notice is-success';
    ui.cartNotice.textContent = text;
  }

  /* ---------- Load a ready configuration (menu, recipes, random) ---------- */
  function loadConfig(cfg, name) {
    if (!byId(SIZES, cfg.size) || !byId(BASES, cfg.base)) return false;
    state.size = cfg.size;
    state.base = cfg.base;
    state.toppings = cfg.toppings.filter((id, i, arr) => byId(INGREDIENTS, id) && arr.indexOf(id) === i).slice(0, MAX_TOPPINGS);
    state.presetName = name || null;
    state.qty = 1;
    setFilter('all');
    update();
    return true;
  }

  function randomPizza() {
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const ids = INGREDIENTS.map((item) => item.id);
    for (let i = ids.length - 1; i > 0; i--) {          // Fisher–Yates shuffle
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    const count = 2 + Math.floor(Math.random() * 4);   // 2..5 toppings
    loadConfig({ size: pick(SIZES).id, base: pick(BASES).id, toppings: ids.slice(0, count) }, null);
    notify('Случайная пицца: ' + describeFor(state) + '.', 'info');
  }

  /* ---------- Reset and storage ---------- */
  function resetBuilder() {
    state.size = 's30'; state.base = null; state.toppings = []; state.promo = null; state.qty = 1; state.presetName = null;
    ui.promoInput.value = '';
    ui.promoInput.classList.remove('is-error', 'is-ok');
    ui.promoMsg.textContent = ''; ui.promoMsg.className = 'field-msg';
    setFilter('all');
    update();
    notify('Сборка начата заново.', 'info');
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        size: state.size, base: state.base, toppings: state.toppings, promo: state.promo, qty: state.qty, presetName: state.presetName, cart: state.cart
      }));
    } catch (e) { /* storage may be blocked for file:// in some browsers */ }
  }

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!data) return;
      if (byId(SIZES, data.size)) state.size = data.size;
      if (byId(BASES, data.base)) state.base = data.base;
      if (Array.isArray(data.toppings)) {
        // keep only known ids, drop duplicates, respect the limit
        state.toppings = data.toppings.filter((id, i, arr) => byId(INGREDIENTS, id) && arr.indexOf(id) === i).slice(0, MAX_TOPPINGS);
      }
      if (data.promo && PROMOS[data.promo] && state.base) { state.promo = data.promo; ui.promoInput.value = data.promo; }
      if (Number.isInteger(data.qty) && data.qty >= 1 && data.qty <= MAX_QTY) state.qty = data.qty;
      if (Array.isArray(data.cart)) state.cart = data.cart.filter((item) => item && typeof item.unit === 'number' && !item.done);
      if (typeof data.presetName === 'string') state.presetName = data.presetName;
      if (!state.base) state.toppings = [];
    } catch (e) { /* ignore broken data */ }
  }

  /* ---------- Events ---------- */
  ui.sizeOptions.addEventListener('change', (e) => setSize(e.target.value));
  ui.baseOptions.addEventListener('change', (e) => setBase(e.target.value));

  ui.toppingList.addEventListener('click', (e) => {
    const card = e.target.closest('.top-card');
    if (card) toggleTopping(card.dataset.id);
  });
  // a disabled button swallows clicks, so explain the lock from the wrapper
  ui.toppingGroup.addEventListener('pointerdown', (e) => {
    if (!state.base && e.target.closest('.toppings')) {
      ui.toppingNote.classList.add('is-error');
      notify('Сначала выберите тесто.', 'error');
    }
  });

  ui.filters.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (chip) setFilter(chip.dataset.filter);
  });

  ui.chips.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove]');
    if (btn) removeTopping(btn.dataset.remove);
  });

  ui.promoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    applyPromo(ui.promoInput.value);
  });
  ui.promoInput.addEventListener('input', () => {
    ui.promoInput.classList.remove('is-error');
    ui.promoInput.removeAttribute('aria-invalid');
    if (ui.promoMsg.classList.contains('is-error')) { ui.promoMsg.textContent = ''; ui.promoMsg.className = 'field-msg'; }
  });

  ui.qtyMinus.addEventListener('click', () => { if (state.qty > 1) { state.qty -= 1; update(); } });
  ui.qtyPlus.addEventListener('click', () => {
    if (state.qty < MAX_QTY) { state.qty += 1; update(); }
    else notify('За один раз можно добавить до ' + MAX_QTY + ' пицц.', 'error');
  });

  ui.add.addEventListener('click', addToCart);
  $('#randomBtn').addEventListener('click', randomPizza);
  $('#saveRecipeBtn').addEventListener('click', () => {
    if (!state.base) { notify('Сначала выберите тесто, потом сохраните рецепт.', 'error'); return; }
    if (window.pizzaSections) window.pizzaSections.openSave();
  });
  ui.mbarAdd.addEventListener('click', addToCart);
  ui.reset.addEventListener('click', resetBuilder);

  ui.cartList.addEventListener('click', (e) => {
    const btn = e.target.closest('.cart-item__del');
    if (btn) removeFromCart(btn.dataset.uid, btn.closest('.cart-item'));
  });
  ui.checkout.addEventListener('click', checkout);

  /* ---------- 3D scene ---------- */
  let scene3d = null;
  function initScene() {
    if (!window.Pizza3D || !window.THREE) { ui.fallback.hidden = false; ui.hint.hidden = true; return; }
    scene3d = window.Pizza3D.create(ui.scene, {
      ingredients: INGREDIENTS,
      bases: BASES,
      onHover(id, x, y) {
        if (!id) { ui.tip.hidden = true; return; }
        const item = byId(INGREDIENTS, id);
        ui.tip.textContent = '';
        ui.tip.append(el('strong', '', item.name), el('span', '', '+' + item.price + ' ₽, нажмите, чтобы убрать'));
        ui.tip.style.left = x + 'px';
        ui.tip.style.top = y + 'px';
        ui.tip.hidden = false;
      },
      onPick(id) { removeTopping(id); ui.tip.hidden = true; }
    });
    if (!scene3d) { ui.fallback.hidden = false; ui.hint.hidden = true; }
  }

  /* ---------- Start ---------- */
  buildSizeOptions();
  buildBaseOptions();
  buildToppings();
  load();
  initScene();
  update();
  renderCart(false);

  // expose for the console and automated checks
  window.pizzaApp = {
    state, SIZES, BASES, INGREDIENTS, MAX_QTY,
    calcPrice, calcPriceFor, describeFor, pizzaSvg, addTopping, removeTopping, setSize, setBase,
    loadConfig, addConfigToCart, cartSum, takeCart, showCartNotice, notify,
    helpers: { $, $$, byId, rub, plural, el, seeded, hashStr }
  };
})();
