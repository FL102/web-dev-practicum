/* Menu, orders and statistics: the sections around the builder.
   Uses the public API from script.js (window.pizzaApp). Plain script, works from file://. */
(function () {
  'use strict';

  const app = window.pizzaApp;
  if (!app) return;
  const { SIZES, BASES, INGREDIENTS } = app;
  const { $, $$, byId, rub, plural, el } = app.helpers;

  /* ---------- Reference data ---------- */
  const PRESETS = [
    { id: 'margherita', name: 'Маргарита', base: 'classic', toppings: ['mozzarella', 'tomato', 'basil'], hit: true, popularity: 98 },
    { id: 'pepperoni', name: 'Пепперони', base: 'classic', toppings: ['mozzarella', 'pepperoni'], hit: true, popularity: 95 },
    { id: 'meat', name: 'Мясная', base: 'classic', toppings: ['mozzarella', 'pepperoni', 'bacon', 'chicken'], hit: true, popularity: 87 },
    { id: 'hawaii', name: 'Гавайская', base: 'classic', toppings: ['mozzarella', 'chicken', 'pineapple'], popularity: 74 },
    { id: 'cheese', name: 'Два сыра', base: 'thin', toppings: ['mozzarella', 'parmesan'], popularity: 71 },
    { id: 'spicy', name: 'Острая', base: 'thin', toppings: ['mozzarella', 'pepperoni', 'jalapeno', 'pepper'], popularity: 66 },
    { id: 'mushroom', name: 'Грибная', base: 'whole', toppings: ['mozzarella', 'mushroom', 'parmesan'], popularity: 62 },
    { id: 'garden', name: 'Огород', base: 'whole', toppings: ['tomato', 'pepper', 'olive', 'mushroom', 'basil'], popularity: 54 }
  ];

  const FLOW = [
    { id: 'new', label: 'Принят', color: '#2B55C7' },
    { id: 'cooking', label: 'Готовится', color: '#E39A1E' },
    { id: 'ready', label: 'Готов', color: '#2F7D32' },
    { id: 'done', label: 'Выдан', color: '#8A948B' }
  ];
  const CANCELLED = { id: 'cancelled', label: 'Отменён', color: '#B3261E' };
  const ALL_STATUSES = FLOW.concat(CANCELLED);
  const ACTIVE = ['new', 'cooking', 'ready'];
  const SIZE_COLORS = { s25: '#F4BE3E', s30: '#D23C25', s35: '#2F7D32' };
  const STORAGE_KEY = 'pech9-sections';
  const KITCHEN_STEP_MS = 7000;

  /* ---------- Data and view state ---------- */
  const data = { recipes: [], orders: [], kitchen: true, nextNo: 1001 };
  const view = {
    current: 'builder',
    menuFilter: 'all', menuQuery: '', menuSort: 'popular', cardSize: {},
    orderFilter: 'all', orderQuery: '',
    editing: null     // { id, status, items } copy of the order being edited
  };

  const ui = {
    views: $$('.view'), tabs: $$('.tab'), mbar: $('#mbar'), badge: $('#ordersBadge'), toasts: $('#toasts'),
    menuGrid: $('#menuGrid'), menuSearch: $('#menuSearch'), menuFilters: $('#menuFilters'), menuSort: $('#menuSort'),
    menuCount: $('#menuCount'), menuEmpty: $('#menuEmpty'), menuEmptyText: $('#menuEmptyText'), menuReset: $('#menuReset'),
    kitchen: $('#kitchenToggle'), orderFilters: $('#orderFilters'), orderSearch: $('#orderSearch'),
    ordersWrap: $('#ordersWrap'), ordersBody: $('#ordersBody'), ordersEmpty: $('#ordersEmpty'), ordersEmptyText: $('#ordersEmptyText'),
    kpis: $('#kpis'), statsGrid: $('#statsGrid'), statsEmpty: $('#statsEmpty'),
    bars: $('#chartIngredients'), donut: $('#sizeDonut'), donutTotal: $('#sizeDonutTotal'), sizeLegend: $('#sizeLegend'),
    strip: $('#statusStrip'), statusLegend: $('#statusLegend'), top: $('#topPizzas'),
    saveDialog: $('#saveDialog'), saveForm: $('#saveForm'), savePreview: $('#savePreview'),
    recipeName: $('#recipeName'), recipeMsg: $('#recipeMsg'), recipeCount: $('#recipeCount'),
    checkoutDialog: $('#checkoutDialog'), checkoutForm: $('#checkoutForm'), checkoutSum: $('#checkoutSum'),
    custName: $('#custName'), custPhone: $('#custPhone'), custAddress: $('#custAddress'), custTime: $('#custTime'),
    addressField: $('#addressField'),
    orderDialog: $('#orderDialog'), orderForm: $('#orderForm'), orderTitle: $('#orderTitle'), orderMeta: $('#orderMeta'),
    orderTimeline: $('#orderTimeline'), orderStatus: $('#orderStatus'), orderItems: $('#orderItems'), orderMsg: $('#orderMsg'),
    orderSum: $('#orderSum'), orderCancel: $('#orderCancel'), orderSave: $('#orderSave')
  };

  /* ---------- Small helpers ---------- */
  const statusById = (id) => ALL_STATUSES.find((s) => s.id === id);
  const hhmm = (ms) => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const pizzasWord = (n) => n + ' ' + plural(n, 'пицца', 'пиццы', 'пицц');
  const isVeg = (toppings) => toppings.every((id) => byId(INGREDIENTS, id).group !== 'meat');
  const isSpicy = (toppings) => toppings.includes('jalapeno');
  const orderTotal = (items) => items.reduce((acc, item) => acc + item.unit * item.qty, 0);
  const orderCount = (items) => items.reduce((acc, item) => acc + item.qty, 0);

  function toast(text, type) {
    const node = el('div', 'toast toast--' + (type || 'info'), text);
    ui.toasts.append(node);
    const items = $$('.toast', ui.toasts);
    if (items.length > 4) items[0].remove();       // keep the stack short
    setTimeout(() => {
      node.classList.add('is-leaving');
      node.addEventListener('animationend', () => node.remove(), { once: true });
    }, 3800);
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) { /* storage blocked */ }
  }
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!saved) return;
      if (Array.isArray(saved.recipes)) data.recipes = saved.recipes.filter((r) => r && r.name && byId(BASES, r.base) && byId(SIZES, r.size));
      if (Array.isArray(saved.orders)) data.orders = saved.orders.filter((o) => o && Array.isArray(o.items) && statusById(o.status));
      if (typeof saved.kitchen === 'boolean') data.kitchen = saved.kitchen;
      if (Number.isInteger(saved.nextNo)) data.nextNo = saved.nextNo;
    } catch (e) { /* ignore broken data */ }
  }

  /* =====================================================================
     Views (tabs)
     ===================================================================== */
  const VIEWS = ['builder', 'menu', 'orders', 'stats'];

  function showView(name) {
    if (!VIEWS.includes(name)) name = 'builder';
    const changed = view.current !== name;
    view.current = name;
    ui.views.forEach((v) => {
      const on = v.dataset.view === name;
      v.hidden = !on;
      if (on && changed) { v.classList.remove('is-entering'); void v.offsetWidth; v.classList.add('is-entering'); }
    });
    ui.tabs.forEach((tab) => {
      const on = tab.dataset.tab === name;
      tab.classList.toggle('is-active', on);
      if (on) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
    });
    ui.mbar.classList.toggle('is-off', name !== 'builder');
    if (name === 'menu') renderMenu();
    if (name === 'orders') renderOrders();
    if (name === 'stats') renderStats();
  }

  function route() {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (hash === 'cart') {
      showView('builder');
      $('#cart').scrollIntoView({ behavior: 'smooth' });
      return;
    }
    showView(VIEWS.includes(hash) ? hash : 'builder');
    if (hash !== 'builder' || !location.hash) window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function go(name) {
    if (location.hash === '#' + name) route();
    else location.hash = name;
  }

  /* =====================================================================
     Menu
     ===================================================================== */
  function allDishes() {
    const presets = PRESETS.map((p) => Object.assign({ mine: false }, p));
    const mine = data.recipes.map((r) => ({ id: r.id, name: r.name, base: r.base, toppings: r.toppings, size: r.size, mine: true, hit: false, popularity: 0 }));
    return mine.concat(presets);
  }

  function dishPrice(dish) {
    const size = view.cardSize[dish.id] || dish.size || 's30';
    return app.calcPriceFor({ size, base: dish.base, toppings: dish.toppings }).total;
  }

  function visibleDishes() {
    const q = view.menuQuery.trim().toLowerCase();
    let list = allDishes().filter((d) => {
      if (view.menuFilter === 'hit' && !d.hit) return false;
      if (view.menuFilter === 'veg' && !isVeg(d.toppings)) return false;
      if (view.menuFilter === 'spicy' && !isSpicy(d.toppings)) return false;
      if (view.menuFilter === 'mine' && !d.mine) return false;
      if (!q) return true;
      const words = [d.name].concat(d.toppings.map((id) => byId(INGREDIENTS, id).name)).join(' ').toLowerCase();
      return words.includes(q);
    });
    const sorters = {
      popular: (a, b) => (b.mine - a.mine) || (b.popularity - a.popularity),
      cheap: (a, b) => dishPrice(a) - dishPrice(b),
      expensive: (a, b) => dishPrice(b) - dishPrice(a),
      name: (a, b) => a.name.localeCompare(b.name, 'ru')
    };
    list = list.slice().sort(sorters[view.menuSort]);
    return list;
  }

  function renderMenu() {
    const list = visibleDishes();
    const total = allDishes().length;
    ui.menuGrid.textContent = '';
    list.forEach((dish, i) => ui.menuGrid.append(dishCard(dish, i)));
    ui.menuCount.textContent = list.length === total ? 'Всего ' + total + ' ' + plural(total, 'пицца', 'пиццы', 'пицц')
      : 'Показано ' + list.length + ' из ' + total;
    ui.menuEmpty.hidden = list.length > 0;
    if (!list.length) {
      ui.menuEmptyText.textContent = view.menuFilter === 'mine' && !data.recipes.length && !view.menuQuery
        ? 'Своих рецептов пока нет. Соберите пиццу в конструкторе и нажмите «Сохранить как свой рецепт».'
        : 'По запросу «' + view.menuQuery.trim() + '» ничего не нашлось. Попробуйте другое название или ингредиент.';
      if (!view.menuQuery.trim() && view.menuFilter !== 'mine') ui.menuEmptyText.textContent = 'В этой подборке пока ничего нет.';
    }
  }

  function dishCard(dish, index) {
    const card = el('article', 'dish' + (dish.mine ? ' is-mine' : ''));
    card.dataset.id = dish.id;
    card.style.animationDelay = Math.min(index * 40, 320) + 'ms';

    const tags = el('div', 'dish__tags');
    if (dish.mine) tags.append(el('span', 'tag tag--mine', 'Мой рецепт'));
    if (dish.hit) tags.append(el('span', 'tag tag--hit', 'Хит'));
    if (isVeg(dish.toppings)) tags.append(el('span', 'tag tag--veg', 'Без мяса'));
    if (isSpicy(dish.toppings)) tags.append(el('span', 'tag tag--spicy', 'Острая'));
    card.append(tags);

    if (dish.mine) {
      const del = el('button', 'dish__del', '×');
      del.type = 'button';
      del.dataset.action = 'delete';
      del.setAttribute('aria-label', 'Удалить рецепт ' + dish.name);
      card.append(del);
    }

    const pic = el('div', 'dish__pic');
    pic.append(app.pizzaSvg(dish));
    const base = byId(BASES, dish.base);
    const names = dish.toppings.map((id) => byId(INGREDIENTS, id).name.toLowerCase());
    card.append(pic, el('h3', '', dish.name),
      el('p', 'dish__desc', base.name + ' тесто, томатный соус' + (names.length ? ', ' + names.join(', ') : '') + '.'));

    const sizes = el('div', 'dish__sizes');
    sizes.setAttribute('role', 'group');
    sizes.setAttribute('aria-label', 'Размер');
    const current = view.cardSize[dish.id] || dish.size || 's30';
    SIZES.forEach((size) => {
      const b = el('button', size.id === current ? 'is-active' : '', size.cm + ' см');
      b.type = 'button';
      b.dataset.size = size.id;
      b.setAttribute('aria-pressed', String(size.id === current));
      sizes.append(b);
    });

    const foot = el('div', 'dish__foot');
    const price = el('p', 'dish__price', rub(dishPrice(dish)) + ' ₽');
    const actions = el('div', 'dish__actions');
    const edit = el('button', 'icon-btn', 'Изменить');
    edit.type = 'button'; edit.dataset.action = 'edit';
    edit.setAttribute('aria-label', 'Открыть ' + dish.name + ' в конструкторе');
    const add = el('button', 'icon-btn icon-btn--primary', 'В корзину');
    add.type = 'button'; add.dataset.action = 'add';
    actions.append(edit, add);
    foot.append(price, actions);
    card.append(sizes, foot);
    return card;
  }

  function findDish(id) { return allDishes().find((d) => d.id === id); }

  ui.menuGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.dish');
    if (!card) return;
    const dish = findDish(card.dataset.id);
    if (!dish) return;

    const sizeBtn = e.target.closest('[data-size]');
    if (sizeBtn) {
      view.cardSize[dish.id] = sizeBtn.dataset.size;
      $$('[data-size]', card).forEach((b) => {
        const on = b === sizeBtn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      const price = $('.dish__price', card);
      price.textContent = rub(dishPrice(dish)) + ' ₽';
      price.classList.remove('is-tick'); void price.offsetWidth; price.classList.add('is-tick');
      return;
    }

    const action = e.target.closest('[data-action]');
    if (!action) return;
    const size = view.cardSize[dish.id] || dish.size || 's30';
    const cfg = { size, base: dish.base, toppings: dish.toppings.slice() };

    if (action.dataset.action === 'add') {
      app.addConfigToCart(cfg, 1, dish.name);
      action.textContent = 'Добавлено';
      action.classList.add('is-done');
      setTimeout(() => { action.textContent = 'В корзину'; action.classList.remove('is-done'); }, 1400);
      toast(dish.name + ' ' + byId(SIZES, size).cm + ' см в корзине.', 'success');
    } else if (action.dataset.action === 'edit') {
      app.loadConfig(cfg, dish.name);
      go('builder');
      toast(dish.name + ' открыта в конструкторе. Меняйте что угодно.', 'info');
    } else if (action.dataset.action === 'delete') {
      data.recipes = data.recipes.filter((r) => r.id !== dish.id);
      save();
      card.classList.add('is-leaving');
      card.addEventListener('animationend', () => renderMenu(), { once: true });
      toast('Рецепт «' + dish.name + '» удалён.', 'info');
    }
  });

  let menuTimer = null;
  ui.menuSearch.addEventListener('input', () => {
    clearTimeout(menuTimer);
    menuTimer = setTimeout(() => { view.menuQuery = ui.menuSearch.value; renderMenu(); }, 200);
  });
  ui.menuFilters.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-menu-filter]');
    if (!chip) return;
    view.menuFilter = chip.dataset.menuFilter;
    $$('[data-menu-filter]', ui.menuFilters).forEach((c) => {
      const on = c === chip;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', String(on));
    });
    renderMenu();
  });
  ui.menuSort.addEventListener('change', () => { view.menuSort = ui.menuSort.value; renderMenu(); });
  ui.menuReset.addEventListener('click', () => {
    view.menuQuery = ''; ui.menuSearch.value = '';
    $('[data-menu-filter="all"]', ui.menuFilters).click();
  });

  /* =====================================================================
     Save recipe dialog
     ===================================================================== */
  function openSave() {
    const s = app.state;
    if (!s.base) return;
    ui.savePreview.textContent = '';
    ui.savePreview.append(app.pizzaSvg(s), el('span', '', app.describeFor(s)));
    ui.recipeName.value = s.presetName ? s.presetName + ' по-моему' : '';
    fieldState(ui.recipeName, ui.recipeMsg, '', null);
    updateCounter();
    ui.saveDialog.showModal();
    ui.recipeName.focus();
  }

  function updateCounter() {
    const n = ui.recipeName.value.length;
    ui.recipeCount.textContent = n + ' / 24';
    ui.recipeCount.classList.toggle('is-full', n >= 24);
  }

  function validateRecipeName(raw) {
    const name = raw.trim().replace(/\s+/g, ' ');
    if (!name) return { error: 'Введите название пиццы.' };
    if (name.length < 2) return { error: 'Название слишком короткое: нужно хотя бы 2 символа.' };
    if (!/^[A-Za-zА-Яа-яЁё0-9 -]+$/.test(name)) return { error: 'Можно использовать буквы, цифры, пробел и дефис.' };
    const taken = allDishes().some((d) => d.name.toLowerCase() === name.toLowerCase());
    if (taken) return { error: 'Пицца «' + name + '» уже есть в меню. Придумайте другое название.' };
    return { name };
  }

  function fieldState(input, msg, text, type) {
    input.classList.remove('is-error', 'is-ok');
    msg.className = 'field-msg';
    msg.textContent = text;
    if (type) { input.classList.add('is-' + type); msg.classList.add('is-' + type); }
    if (type === 'error') input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }

  ui.recipeName.addEventListener('input', () => {
    updateCounter();
    if (ui.recipeName.classList.contains('is-error')) fieldState(ui.recipeName, ui.recipeMsg, '', null);
  });
  ui.saveForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const result = validateRecipeName(ui.recipeName.value);
    if (result.error) { fieldState(ui.recipeName, ui.recipeMsg, result.error, 'error'); ui.recipeName.focus(); return; }
    const s = app.state;
    data.recipes.unshift({ id: 'r' + Date.now(), name: result.name, size: s.size, base: s.base, toppings: s.toppings.slice() });
    s.presetName = result.name;
    save();
    ui.saveDialog.close();
    toast('Рецепт «' + result.name + '» сохранён. Он в меню, в подборке «Мои».', 'success');
  });

  /* =====================================================================
     Checkout dialog
     ===================================================================== */
  function fillTimes() {
    ui.custTime.textContent = '';
    const asap = el('option', '', 'Как можно скорее, около 40 минут');
    asap.value = 'asap';
    ui.custTime.append(asap);
    const start = new Date();
    start.setMinutes(start.getMinutes() < 30 ? 30 : 60, 0, 0);
    start.setHours(start.getHours() + 1);
    for (let i = 0; i < 6; i++) {
      const t = new Date(start.getTime() + i * 30 * 60000);
      const opt = el('option', '', 'К ' + hhmm(t.getTime()));
      opt.value = hhmm(t.getTime());
      ui.custTime.append(opt);
    }
  }

  function openCheckout() {
    const sum = app.cartSum();
    if (!sum) return;
    ui.checkoutSum.textContent = rub(sum);
    fillTimes();
    [[ui.custName, '#custNameMsg'], [ui.custPhone, '#custPhoneMsg'], [ui.custAddress, '#custAddressMsg']]
      .forEach(([input, msg]) => fieldState(input, $(msg), '', null));
    syncMode();
    ui.checkoutDialog.showModal();
    ui.custName.focus();
  }

  function mode() { return $('input[name="mode"]:checked', ui.checkoutForm).value; }
  function syncMode() { ui.addressField.classList.toggle('is-hidden', mode() !== 'delivery'); }

  // +7 900 000-00-00 while typing
  function formatPhone(raw) {
    let d = raw.replace(/\D/g, '');
    if (d.startsWith('8')) d = '7' + d.slice(1);
    if (d && !d.startsWith('7')) d = '7' + d;
    d = d.slice(0, 11);
    let out = '+' + d.slice(0, 1);
    if (d.length > 1) out += ' ' + d.slice(1, 4);
    if (d.length > 4) out += ' ' + d.slice(4, 7);
    if (d.length > 7) out += '-' + d.slice(7, 9);
    if (d.length > 9) out += '-' + d.slice(9, 11);
    return d ? out : '';
  }

  function validateCheckout() {
    let ok = true;
    const name = ui.custName.value.trim();
    const phoneDigits = ui.custPhone.value.replace(/\D/g, '');
    const address = ui.custAddress.value.trim();
    const check = (input, msgSel, error) => {
      fieldState(input, $(msgSel), error || '', error ? 'error' : 'ok');
      if (error && ok) { input.focus(); ok = false; }
    };
    check(ui.custName, '#custNameMsg',
      !name ? 'Укажите имя, чтобы курьер знал, к кому обратиться.'
        : name.length < 2 ? 'Имя слишком короткое.'
          : !/^[A-Za-zА-Яа-яЁё -]+$/.test(name) ? 'В имени могут быть только буквы, пробел и дефис.' : '');
    check(ui.custPhone, '#custPhoneMsg',
      !phoneDigits ? 'Укажите телефон для связи.'
        : phoneDigits.length !== 11 ? 'В номере должно быть 11 цифр, сейчас ' + phoneDigits.length + '.' : '');
    if (mode() === 'delivery') {
      check(ui.custAddress, '#custAddressMsg',
        !address ? 'Для доставки нужен адрес.' : address.length < 6 ? 'Адрес слишком короткий: укажите улицу и дом.' : '');
    } else fieldState(ui.custAddress, $('#custAddressMsg'), '', null);
    return ok;
  }

  ui.custPhone.addEventListener('input', () => { ui.custPhone.value = formatPhone(ui.custPhone.value); });
  $('#custMode').addEventListener('change', syncMode);
  [ui.custName, ui.custPhone, ui.custAddress].forEach((input) => input.addEventListener('input', () => {
    if (input.classList.contains('is-error')) fieldState(input, $('#' + input.getAttribute('aria-describedby')), '', null);
  }));

  ui.checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateCheckout()) return;
    const items = app.takeCart();
    if (!items.length) { ui.checkoutDialog.close(); return; }
    const now = Date.now();
    const order = {
      id: 'o' + now, no: data.nextNo++, createdAt: now,
      customer: {
        name: ui.custName.value.trim(), phone: ui.custPhone.value, mode: mode(),
        address: mode() === 'delivery' ? ui.custAddress.value.trim() : '', time: ui.custTime.value
      },
      items: items.map((i) => ({ uid: i.uid, name: i.name, size: i.size, base: i.base, toppings: i.toppings, title: i.title, desc: i.desc, unit: i.unit, qty: i.qty })),
      status: 'new',
      history: [{ status: 'new', at: now }]
    };
    order.total = orderTotal(order.items);
    data.orders.unshift(order);
    save();
    ui.checkoutDialog.close();
    ui.checkoutForm.reset();
    app.showCartNotice('Заказ №' + order.no + ' на ' + rub(order.total) + ' ₽ принят. Следить за ним можно в разделе «Заказы».');
    toast('Заказ №' + order.no + ' принят.', 'success');
    lastStep.set(order.id, now);
    refreshCounters();
  });

  /* =====================================================================
     Orders
     ===================================================================== */
  function visibleOrders() {
    const q = view.orderQuery.trim().toLowerCase().replace('№', '').replace('#', '');
    return data.orders.filter((o) => {
      if (view.orderFilter !== 'all' && o.status !== view.orderFilter) return false;
      if (!q) return true;
      return String(o.no).includes(q) || o.customer.name.toLowerCase().includes(q);
    });
  }

  function renderOrderFilters() {
    ui.orderFilters.textContent = '';
    [{ id: 'all', label: 'Все' }].concat(ALL_STATUSES).forEach((s) => {
      const count = s.id === 'all' ? data.orders.length : data.orders.filter((o) => o.status === s.id).length;
      const chip = el('button', 'chip' + (view.orderFilter === s.id ? ' is-active' : ''), s.label);
      chip.type = 'button';
      chip.dataset.status = s.id;
      chip.setAttribute('aria-pressed', String(view.orderFilter === s.id));
      chip.append(el('span', 'chip__count', String(count)));
      ui.orderFilters.append(chip);
    });
  }

  function progressOf(status) {
    const i = FLOW.findIndex((s) => s.id === status);
    return i === -1 ? 0 : (i + 1) / FLOW.length * 100;
  }

  function renderOrders(flashId) {
    renderOrderFilters();
    const list = visibleOrders();
    ui.ordersBody.textContent = '';
    list.forEach((o) => ui.ordersBody.append(orderRow(o, o.id === flashId)));
    ui.ordersWrap.hidden = list.length === 0;
    ui.ordersEmpty.hidden = list.length > 0;
    const demo = $('[data-demo]', ui.ordersEmpty);
    demo.hidden = data.orders.length > 0;
    $('a', ui.ordersEmpty).hidden = data.orders.length > 0;
    if (!list.length) {
      if (!data.orders.length) ui.ordersEmptyText.textContent = 'Заказов пока нет. Соберите пиццу, добавьте её в корзину и оформите заказ.';
      else if (view.orderQuery.trim()) ui.ordersEmptyText.textContent = 'По запросу «' + view.orderQuery.trim() + '» заказов не нашлось.';
      else ui.ordersEmptyText.textContent = 'Заказов со статусом «' + statusById(view.orderFilter).label + '» нет.';
    }
  }

  function orderRow(o, flash) {
    const tr = el('tr');
    tr.dataset.id = o.id;
    if (o.status === 'cancelled') tr.classList.add('is-cancelled');
    if (flash) tr.classList.add('is-flash');

    const tdNo = el('td');
    tdNo.append(el('span', 'o-no', '№' + o.no), el('span', 'o-time', hhmm(o.createdAt)));

    const tdGuest = el('td', 'o-guest');
    tdGuest.append(el('span', '', o.customer.name),
      el('small', '', o.customer.mode === 'delivery' ? 'Доставка' : 'Самовывоз'));

    const tdItems = el('td');
    const wrap = el('div', 'o-items');
    const pics = el('div', 'o-pics');
    o.items.slice(0, 3).forEach((item) => pics.append(app.pizzaSvg(item)));
    wrap.append(pics, el('span', '', pizzasWord(orderCount(o.items))));
    tdItems.append(wrap);

    const tdSum = el('td', 'o-sum', rub(o.total) + ' ₽');

    const tdStatus = el('td');
    const st = statusById(o.status);
    tdStatus.append(el('span', 'status status--' + st.id, st.label));
    if (o.status !== 'cancelled') {
      const bar = el('div', 'o-progress');
      const fill = el('span');
      fill.style.width = progressOf(o.status) + '%';
      bar.append(fill);
      tdStatus.append(bar);
    }

    const tdAct = el('td');
    const acts = el('div', 'o-actions');
    const next = nextStatus(o.status);
    const nextBtn = el('button', 'icon-btn', next ? next.label : 'Готово');
    nextBtn.type = 'button';
    nextBtn.dataset.action = 'next';
    nextBtn.disabled = !next;
    nextBtn.title = next ? 'Перевести в статус «' + next.label + '»' : 'Заказ закрыт';
    const open = el('button', 'icon-btn', 'Открыть');
    open.type = 'button';
    open.dataset.action = 'open';
    open.setAttribute('aria-label', 'Открыть заказ №' + o.no);
    if (next) acts.append(nextBtn);
    acts.append(open);
    tdAct.append(acts);

    tr.append(tdNo, tdGuest, tdItems, tdSum, tdStatus, tdAct);
    return tr;
  }

  function nextStatus(id) {
    const i = FLOW.findIndex((s) => s.id === id);
    return i >= 0 && i < FLOW.length - 1 ? FLOW[i + 1] : null;
  }

  const lastStep = new Map();   // order id -> time of the last status change
  function advance(order, byKitchen) {
    const next = nextStatus(order.status);
    if (!next) return false;
    order.status = next.id;
    order.history.push({ status: next.id, at: Date.now() });
    lastStep.set(order.id, Date.now());
    save();
    refreshCounters(order.id);
    toast((byKitchen ? 'Кухня: ' : '') + 'заказ №' + order.no + ', ' + next.label.toLowerCase() + '.', next.id === 'ready' ? 'success' : 'info');
    if (view.editing && view.editing.id === order.id) openOrder(order.id);
    return true;
  }

  // the kitchen moves the oldest active order one step forward
  setInterval(() => {
    if (!data.kitchen) return;
    const now = Date.now();
    const candidates = data.orders
      .filter((o) => ACTIVE.includes(o.status))
      .filter((o) => now - (lastStep.get(o.id) || 0) >= KITCHEN_STEP_MS)
      .sort((a, b) => a.createdAt - b.createdAt);
    if (candidates.length) advance(candidates[0], true);
  }, KITCHEN_STEP_MS);

  ui.kitchen.addEventListener('change', () => {
    data.kitchen = ui.kitchen.checked;
    save();
    toast(data.kitchen ? 'Кухня снова принимает заказы в работу.' : 'Кухня на паузе: статусы меняются только вручную.', 'info');
  });

  ui.ordersBody.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const order = data.orders.find((o) => o.id === btn.closest('tr').dataset.id);
    if (!order) return;
    if (btn.dataset.action === 'next') advance(order, false);
    if (btn.dataset.action === 'open') openOrder(order.id);
  });
  ui.orderFilters.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-status]');
    if (!chip) return;
    view.orderFilter = chip.dataset.status;
    renderOrders();
  });
  let orderTimer = null;
  ui.orderSearch.addEventListener('input', () => {
    clearTimeout(orderTimer);
    orderTimer = setTimeout(() => { view.orderQuery = ui.orderSearch.value; renderOrders(); }, 200);
  });

  /* ---------- Order dialog ---------- */
  function openOrder(id) {
    const order = data.orders.find((o) => o.id === id);
    if (!order) return;
    view.editing = { id, status: order.status, items: order.items.map((i) => Object.assign({}, i)) };
    const locked = order.status === 'done' || order.status === 'cancelled';

    ui.orderTitle.textContent = 'Заказ №' + order.no;
    const c = order.customer;
    ui.orderMeta.textContent = 'Оформлен в ' + hhmm(order.createdAt) + '. ' + c.name + ', ' + c.phone + '. '
      + (c.mode === 'delivery' ? 'Доставка: ' + c.address : 'Самовывоз')
      + (c.time && c.time !== 'asap' ? ', к ' + c.time : ', как можно скорее') + '.';

    // timeline
    ui.orderTimeline.textContent = '';
    ui.orderTimeline.classList.toggle('is-cancelled', order.status === 'cancelled');
    const reached = FLOW.findIndex((s) => s.id === order.status);
    FLOW.forEach((s, i) => {
      const li = el('li', '', s.label);
      const at = order.history.find((h) => h.status === s.id);
      if (at) li.append(el('small', '', hhmm(at.at)));
      if (i < reached || (i === reached && s.id === 'done')) li.classList.add('is-done');
      else if (i === reached) li.classList.add('is-current');
      ui.orderTimeline.append(li);
    });

    // status select
    ui.orderStatus.textContent = '';
    (order.status === 'cancelled' ? [CANCELLED] : FLOW).forEach((s) => {
      const opt = el('option', '', s.label);
      opt.value = s.id;
      ui.orderStatus.append(opt);
    });
    ui.orderStatus.value = order.status;
    ui.orderStatus.disabled = locked;
    ui.orderStatus.classList.remove('is-error');

    renderOrderItems(locked);
    ui.orderMsg.className = 'field-msg';
    ui.orderMsg.textContent = order.status === 'done' ? 'Заказ выдан, изменить его уже нельзя.'
      : order.status === 'cancelled' ? 'Заказ отменён.' : '';
    ui.orderSave.disabled = locked;
    ui.orderCancel.disabled = locked;
    ui.orderCancel.classList.remove('is-confirm');
    ui.orderCancel.textContent = 'Отменить заказ';
    if (!ui.orderDialog.open) ui.orderDialog.showModal();
  }

  function renderOrderItems(locked) {
    const items = view.editing.items;
    ui.orderItems.textContent = '';
    items.forEach((item) => {
      const li = el('li', 'order-item');
      li.dataset.uid = item.uid;
      const text = el('div');
      text.append(el('p', 'order-item__title', item.title), el('p', 'order-item__desc', item.desc));
      const qty = el('div', 'qty');
      qty.setAttribute('role', 'group');
      qty.setAttribute('aria-label', 'Количество');
      const minus = el('button', 'qty__btn', item.qty > 1 ? '−' : '×');
      minus.type = 'button'; minus.dataset.op = 'minus';
      minus.setAttribute('aria-label', item.qty > 1 ? 'Уменьшить количество' : 'Убрать пиццу из заказа');
      const plus = el('button', 'qty__btn', '+');
      plus.type = 'button'; plus.dataset.op = 'plus';
      plus.setAttribute('aria-label', 'Увеличить количество');
      plus.disabled = locked || item.qty >= app.MAX_QTY;
      minus.disabled = locked;
      qty.append(minus, el('output', '', String(item.qty)), plus);
      li.append(app.pizzaSvg(item), text, el('p', 'order-item__price', rub(item.unit * item.qty) + ' ₽'), qty);
      ui.orderItems.append(li);
    });
    ui.orderSum.textContent = rub(orderTotal(items));
  }

  ui.orderItems.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-op]');
    if (!btn || !view.editing) return;
    const li = btn.closest('.order-item');
    const item = view.editing.items.find((i) => i.uid === li.dataset.uid);
    if (btn.dataset.op === 'plus' && item.qty < app.MAX_QTY) item.qty += 1;
    else if (btn.dataset.op === 'minus' && item.qty > 1) item.qty -= 1;
    else if (btn.dataset.op === 'minus') {
      view.editing.items = view.editing.items.filter((i) => i !== item);
      li.classList.add('is-leaving');
      li.addEventListener('animationend', () => renderOrderItems(false), { once: true });
      ui.orderSum.textContent = rub(orderTotal(view.editing.items));
      return;
    }
    ui.orderMsg.textContent = ''; ui.orderMsg.className = 'field-msg';
    renderOrderItems(false);
  });

  ui.orderForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const order = data.orders.find((o) => o.id === view.editing.id);
    if (!order) return;
    const showError = (text) => { ui.orderMsg.textContent = text; ui.orderMsg.className = 'field-msg is-error'; };
    if (view.editing.items.length === 0) {
      return showError('В заказе должна остаться хотя бы одна пицца. Если гость передумал, отмените заказ.');
    }
    const newStatus = ui.orderStatus.value;
    const from = FLOW.findIndex((s) => s.id === order.status);
    const to = FLOW.findIndex((s) => s.id === newStatus);
    if (to < from) {
      ui.orderStatus.classList.add('is-error');
      return showError('Статус нельзя вернуть назад: заказ уже «' + statusById(order.status).label.toLowerCase() + '».');
    }
    order.items = view.editing.items;
    order.total = orderTotal(order.items);
    if (newStatus !== order.status) {
      for (let i = from + 1; i <= to; i++) order.history.push({ status: FLOW[i].id, at: Date.now() });
      order.status = newStatus;
      lastStep.set(order.id, Date.now());
    }
    save();
    ui.orderDialog.close();
    toast('Заказ №' + order.no + ' сохранён: ' + pizzasWord(orderCount(order.items)) + ' на ' + rub(order.total) + ' ₽.', 'success');
    refreshCounters(order.id);
  });

  let cancelTimer = null;
  ui.orderCancel.addEventListener('click', () => {
    const order = data.orders.find((o) => o.id === view.editing.id);
    if (!order) return;
    if (!ui.orderCancel.classList.contains('is-confirm')) {   // ask for a second click
      ui.orderCancel.classList.add('is-confirm');
      ui.orderCancel.textContent = 'Точно отменить?';
      clearTimeout(cancelTimer);
      cancelTimer = setTimeout(() => { ui.orderCancel.classList.remove('is-confirm'); ui.orderCancel.textContent = 'Отменить заказ'; }, 3000);
      return;
    }
    order.status = 'cancelled';
    order.history.push({ status: 'cancelled', at: Date.now() });
    save();
    ui.orderDialog.close();
    toast('Заказ №' + order.no + ' отменён.', 'error');
    refreshCounters(order.id);
  });

  ui.orderDialog.addEventListener('close', () => { view.editing = null; });

  /* =====================================================================
     Statistics
     ===================================================================== */
  const kpiIcons = {
    revenue: ['#FFF1D6', '#A15C00', 'M4 17l5-5 4 4 7-8M20 8v5M20 8h-5'],
    orders: ['#E6EEFF', '#2B55C7', 'M6 4h12v16l-3-2-3 2-3-2-3 2zM9 9h6M9 13h6'],
    average: ['#EDF6EA', '#2F7D32', 'M4 20h16M7 16v-5M12 16V6M17 16v-8'],
    pizzas: ['#FFF3EF', '#D23C25', 'M12 3a9 9 0 1 0 9 9h-9zM12 3a9 9 0 0 1 9 9M8 14h.01M11 17h.01M8 10h.01']
  };
  const shownKpi = {};

  function countUp(node, key, target, suffix) {
    const from = shownKpi[key] || 0;
    shownKpi[key] = target;
    const start = performance.now(), dur = 700;
    const step = (t) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      node.textContent = rub(from + (target - from) * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function kpiCard(key, label, value, suffix) {
    const [bg, color, path] = kpiIcons[key];
    const card = el('div', 'kpi');
    const icon = el('span', 'kpi__icon');
    icon.style.background = bg;
    icon.style.color = color;
    icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
    const text = el('div');
    const val = el('p', 'kpi__value', '0');
    text.append(el('p', 'kpi__label', label), val);
    card.append(icon, text);
    ui.kpis.append(card);
    countUp(val, key, value, suffix);
  }

  function renderStats() {
    const has = data.orders.length > 0;
    ui.kpis.hidden = !has;
    ui.statsGrid.hidden = !has;
    ui.statsEmpty.hidden = has;
    if (!has) return;

    const live = data.orders.filter((o) => o.status !== 'cancelled');
    const items = live.flatMap((o) => o.items);
    const revenue = live.reduce((acc, o) => acc + o.total, 0);
    const pizzas = items.reduce((acc, i) => acc + i.qty, 0);

    ui.kpis.textContent = '';
    kpiCard('revenue', 'Выручка', revenue, ' ₽');
    kpiCard('orders', 'Заказов', live.length, '');
    kpiCard('average', 'Средний чек', live.length ? Math.round(revenue / live.length) : 0, ' ₽');
    kpiCard('pizzas', 'Пицц продано', pizzas, '');

    // ingredients
    const counts = {};
    items.forEach((i) => i.toppings.forEach((id) => { counts[id] = (counts[id] || 0) + i.qty; }));
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const max = top.length ? top[0][1] : 1;
    ui.bars.textContent = '';
    if (!top.length) ui.bars.append(el('p', 'card__sub', 'В заказах пока только пиццы без добавок.'));
    top.forEach(([id, n]) => {
      const item = byId(INGREDIENTS, id);
      const row = el('div', 'bar');
      const track = el('div', 'bar__track');
      const fill = el('span', 'bar__fill');
      fill.style.background = item.color;
      if (id === 'mozzarella' || id === 'parmesan') fill.style.boxShadow = 'inset 0 0 0 1px #D9C48F';
      track.append(fill);
      row.append(el('span', '', item.name), track, el('span', 'bar__val', String(n)));
      ui.bars.append(row);
      requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = (n / max * 100) + '%'; }));
    });

    // sizes donut
    const bySize = SIZES.map((s) => ({ s, n: items.filter((i) => i.size === s.id).reduce((a, i) => a + i.qty, 0) }));
    let acc = 0;
    const stops = bySize.map(({ s, n }) => {
      const from = acc / (pizzas || 1) * 100;
      acc += n;
      return SIZE_COLORS[s.id] + ' ' + from + '% ' + (acc / (pizzas || 1) * 100) + '%';
    });
    ui.donut.style.background = pizzas ? 'conic-gradient(' + stops.join(', ') + ')' : '';
    ui.donutTotal.textContent = pizzas;
    ui.sizeLegend.textContent = '';
    bySize.forEach(({ s, n }) => {
      const li = el('li');
      const dot = el('i'); dot.style.background = SIZE_COLORS[s.id];
      li.append(dot, document.createTextNode(s.cm + ' см'), el('b', '', (pizzas ? Math.round(n / pizzas * 100) : 0) + '%'));
      ui.sizeLegend.append(li);
    });

    // statuses
    ui.strip.textContent = '';
    ui.statusLegend.textContent = '';
    ALL_STATUSES.forEach((s) => {
      const n = data.orders.filter((o) => o.status === s.id).length;
      const part = el('span');
      part.style.background = s.color;
      part.style.width = (n / data.orders.length * 100) + '%';
      part.title = s.label + ': ' + n;
      ui.strip.append(part);
      const li = el('li');
      const dot = el('i'); dot.style.background = s.color;
      li.append(dot, document.createTextNode(s.label), el('b', '', String(n)));
      ui.statusLegend.append(li);
    });

    // top pizzas by name
    const groups = {};
    items.forEach((i) => {
      const key = i.name || 'Своя пицца';
      if (!groups[key]) groups[key] = { name: key, n: 0, sample: i };
      groups[key].n += i.qty;
    });
    ui.top.textContent = '';
    Object.values(groups).sort((a, b) => b.n - a.n).slice(0, 5).forEach((g) => {
      const li = el('li');
      li.append(app.pizzaSvg(g.sample), el('strong', '', g.name), el('span', '', g.n + ' шт.'));
      ui.top.append(li);
    });
  }

  /* =====================================================================
     Demo orders, counters
     ===================================================================== */
  function addDemoOrders() {
    const names = ['Анна', 'Илья', 'Мария', 'Олег', 'Светлана', 'Дмитрий', 'Екатерина', 'Тимур'];
    const statuses = ['done', 'done', 'done', 'cancelled', 'ready', 'cooking', 'new', 'new'];
    const now = Date.now();
    statuses.forEach((status, k) => {
      const count = 1 + Math.floor(Math.random() * 3);
      const items = [];
      for (let j = 0; j < count; j++) {
        const preset = PRESETS[Math.floor(Math.random() * PRESETS.length)];
        const size = SIZES[Math.floor(Math.random() * SIZES.length)].id;
        const cfg = { size, base: preset.base, toppings: preset.toppings.slice() };
        const price = app.calcPriceFor(cfg);
        items.push({
          uid: now + '-' + k + '-' + j, name: preset.name, size, base: preset.base, toppings: cfg.toppings,
          title: preset.name + ', ' + byId(SIZES, size).cm + ' см, ' + byId(BASES, preset.base).name.toLowerCase() + ' тесто',
          desc: cfg.toppings.map((id) => byId(INGREDIENTS, id).name.toLowerCase()).join(', '),
          unit: price.total, qty: Math.random() > 0.75 ? 2 : 1
        });
      }
      const createdAt = now - (statuses.length - k) * 17 * 60000;
      const history = [{ status: 'new', at: createdAt }];
      const reach = status === 'cancelled' ? 0 : FLOW.findIndex((s) => s.id === status);
      for (let i = 1; i <= reach; i++) history.push({ status: FLOW[i].id, at: createdAt + i * 9 * 60000 });
      if (status === 'cancelled') history.push({ status: 'cancelled', at: createdAt + 5 * 60000 });
      const delivery = k % 3 !== 1;
      data.orders.unshift({
        id: 'd' + now + k, no: data.nextNo++, createdAt,
        customer: { name: names[k], phone: '+7 900 000-00-0' + k, mode: delivery ? 'delivery' : 'pickup', address: delivery ? 'ул. Лесная, ' + (3 + k * 4) : '', time: 'asap' },
        items, total: orderTotal(items), status, history
      });
      lastStep.set('d' + now + k, now);
    });
    save();
    toast('Добавлено ' + statuses.length + ' демо-заказов.', 'success');
    refreshCounters();
  }
  $$('[data-demo]').forEach((btn) => btn.addEventListener('click', addDemoOrders));

  function refreshCounters(flashId) {
    const active = data.orders.filter((o) => ACTIVE.includes(o.status)).length;
    const before = ui.badge.textContent;
    ui.badge.textContent = active;
    ui.badge.hidden = active === 0;
    if (String(active) !== before && active > 0) { ui.badge.classList.remove('is-bump'); void ui.badge.offsetWidth; ui.badge.classList.add('is-bump'); }
    if (view.current === 'orders') renderOrders(flashId);
    if (view.current === 'stats') renderStats();
  }

  /* ---------- Dialog close buttons ---------- */
  $$('[data-close]').forEach((btn) => btn.addEventListener('click', () => btn.closest('dialog').close()));
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));   // click on the backdrop

  /* ---------- Start ---------- */
  load();
  ui.kitchen.checked = data.kitchen;
  window.addEventListener('hashchange', route);
  route();
  refreshCounters();

  window.pizzaSections = { openSave, openCheckout, showView, data, PRESETS, addDemoOrders };
})();
