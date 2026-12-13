import {
  CATEGORIES, UNITS, categoryById, validateItem, createItem,
  filterItems, countStats, groupByCategory, formatQty, plural,
} from './logic.js';
import * as db from './db.js';

const $ = (sel) => document.querySelector(sel);

const state = {
  items: [],
  view: 'list',
  filter: new URLSearchParams(location.search).get('filter') === 'todo' ? 'todo' : 'all',
  category: null,
  editingId: null,
  lastDeleted: null,
};

const DEMO = [
  ['Молоко 3,2%', 2, 'шт.', 'dairy', true],
  ['Хлеб бородинский', 1, 'шт.', 'bakery', false, true],
  ['Яйца С1', 10, 'шт.', 'dairy'],
  ['Сыр российский', 200, 'г', 'dairy'],
  ['Помидоры', 500, 'г', 'veg'],
  ['Огурцы', 500, 'г', 'veg', false, true],
  ['Бананы', 1, 'кг', 'fruit'],
  ['Яблоки', 1.5, 'кг', 'fruit', true],
  ['Куриное филе', 1, 'кг', 'meat'],
  ['Гречка', 1, 'уп.', 'bakery', false, true],
  ['Сок апельсиновый', 1, 'л', 'drinks'],
  ['Губки для посуды', 1, 'уп.', 'home'],
];

async function seedIfFirstRun() {
  if (await db.getMeta('seeded')) return;
  const now = Date.now();
  await Promise.all(DEMO.map(([name, qty, unit, category, favorite, bought], i) => db.putItem(
    createItem({ name, qty, unit, category, favorite, bought, createdAt: now - i * 60000 }, now - i * 60000),
  )));
  await db.setMeta('seeded', true);
}

/* ---------- rendering ---------- */

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function renderList() {
  const stats = countStats(state.items);
  $('#c-all').textContent = stats.total;
  $('#c-todo').textContent = stats.left;
  $('#c-done').textContent = stats.bought;
  document.querySelectorAll('.chip').forEach((chip) => {
    const active = chip.dataset.filter === state.filter;
    chip.classList.toggle('is-active', active);
    chip.setAttribute('aria-selected', active);
  });

  const catFilter = $('#cat-filter');
  catFilter.hidden = !state.category;
  if (state.category) {
    const c = categoryById(state.category);
    $('#cat-filter-name').textContent = `${c.icon} ${c.title}`;
  }

  const list = filterItems(state.items, { filter: state.filter, category: state.category });
  $('#items').innerHTML = list.map((item) => {
    const c = categoryById(item.category);
    return `
      <li class="item${item.bought ? ' is-bought' : ''}" data-id="${item.id}">
        <label class="check">
          <input type="checkbox" ${item.bought ? 'checked' : ''} aria-label="Куплено: ${escapeHtml(item.name)}">
          <span></span>
        </label>
        <span class="emoji" aria-hidden="true">${c.icon}</span>
        <button class="item-body" data-action="edit">
          <span class="name">${escapeHtml(item.name)}${item.favorite ? ' <i class="star" title="Избранное">★</i>' : ''}</span>
          <span class="qty">${formatQty(item)}</span>
        </button>
        <button class="more" data-action="delete" aria-label="Удалить ${escapeHtml(item.name)}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>
        </button>
      </li>`;
  }).join('');

  const empty = $('#empty');
  empty.hidden = list.length > 0;
  if (!list.length) {
    empty.textContent = state.items.length
      ? (state.filter === 'done' ? 'Пока ничего не куплено' : 'Всё куплено, можно идти домой 🎉')
      : 'Список пуст. Добавьте первый товар в поле выше.';
  }
  $('#left').textContent = stats.total
    ? `Осталось купить: ${stats.left} ${plural(stats.left, 'товар', 'товара', 'товаров')}`
    : '';
}

function renderCategories() {
  const groups = groupByCategory(state.items);
  const all = `<li><button data-cat=""><span class="emoji">📋</span><span>Все товары</span><b>${state.items.length}</b></button></li>`;
  $('#cats').innerHTML = all + CATEGORIES.map((c) => {
    const g = groups.find((x) => x.id === c.id);
    return `<li><button data-cat="${c.id}"><span class="emoji">${c.icon}</span><span>${c.title}</span><b>${g ? g.total : 0}</b></button></li>`;
  }).join('');
}

function renderStats() {
  const s = countStats(state.items);
  $('#s-total').textContent = s.total;
  $('#s-bought').textContent = s.bought;
  $('#s-left').textContent = s.left;
  $('#s-pct').textContent = `${s.percent}%`;
  $('#donut').setAttribute('stroke-dasharray', `${s.percent} ${100 - s.percent}`);
  const groups = groupByCategory(state.items);
  const max = Math.max(1, ...groups.map((g) => g.total));
  $('#bycat').innerHTML = groups.map((g) => `
    <li><span class="emoji">${g.icon}</span><span class="bc-name">${g.title}</span>
      <span class="bar"><i style="width:${(g.total / max) * 100}%"></i></span><b>${g.total}</b></li>`).join('');
  $('#clear-bought').disabled = s.bought === 0;
}

const TITLES = { list: 'Мой список', categories: 'Категории', stats: 'Статистика' };

function render() {
  $('#title').textContent = TITLES[state.view];
  document.querySelectorAll('.tab').forEach((tab) => {
    const active = tab.dataset.view === state.view;
    tab.classList.toggle('is-active', active);
    if (active) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
  });
  ['list', 'categories', 'stats'].forEach((v) => { $(`#view-${v}`).hidden = v !== state.view; });
  renderList();
  renderCategories();
  renderStats();
}

/* ---------- actions ---------- */

async function reload() {
  state.items = await db.getAllItems();
  render();
}

let toastTimer;
function toast(text, undo) {
  const el = $('#toast');
  $('#toast-text').textContent = text;
  const btn = $('#toast-undo');
  btn.hidden = !undo;
  btn.onclick = undo ? async () => { el.hidden = true; await undo(); } : null;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4000);
}

async function toggleBought(id, bought) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  await db.putItem({ ...item, bought, updatedAt: Date.now() });
  await reload();
}

async function removeItem(id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  await db.deleteItem(id);
  await reload();
  toast(`«${item.name}» удалён`, async () => { await db.putItem(item); await reload(); });
}

/* ---------- item form (sheet) ---------- */

const sheet = $('#sheet');
const form = $('#item-form');
form.unit.innerHTML = UNITS.map((u) => `<option>${u}</option>`).join('');
form.category.innerHTML = CATEGORIES.map((c) => `<option value="${c.id}">${c.icon} ${c.title}</option>`).join('');

function showErrors(errors) {
  form.querySelectorAll('[data-err]').forEach((el) => {
    const msg = errors[el.dataset.err] ?? '';
    el.textContent = msg;
    const input = form.elements[el.dataset.err];
    if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  });
}

function openSheet(item = null, name = '') {
  state.editingId = item?.id ?? null;
  $('#sheet-title').textContent = item ? 'Изменить товар' : 'Новый товар';
  $('#sheet-submit').textContent = item ? 'Сохранить' : 'Добавить';
  form.name.value = item?.name ?? name;
  form.qty.value = item ? String(item.qty).replace('.', ',') : '1';
  form.unit.value = item?.unit ?? 'шт.';
  form.category.value = item?.category ?? state.category ?? 'other';
  form.favorite.checked = item?.favorite ?? false;
  showErrors({});
  sheet.showModal();
  if (!item) form.name.focus();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = {
    name: form.name.value,
    qty: form.qty.value,
    unit: form.unit.value,
    category: form.category.value,
    favorite: form.favorite.checked,
  };
  const errors = validateItem(data);
  showErrors(errors);
  if (Object.keys(errors).length) {
    form.querySelector('[aria-invalid="true"]')?.focus();
    return;
  }
  const old = state.items.find((i) => i.id === state.editingId);
  await db.putItem(createItem(old ? { ...old, ...data } : data));
  sheet.close();
  $('#quick-name').value = '';
  await reload();
  toast(old ? 'Изменения сохранены' : `«${data.name.trim()}» добавлен в список`);
});

form.addEventListener('input', (e) => {
  const err = form.querySelector(`[data-err="${e.target.name}"]`);
  if (err && err.textContent) { err.textContent = ''; e.target.setAttribute('aria-invalid', 'false'); }
});

$('#sheet-close').onclick = () => sheet.close();
$('#sheet-cancel').onclick = () => sheet.close();
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });

/* ---------- events ---------- */

$('#quick-form').addEventListener('submit', (e) => {
  e.preventDefault();
  openSheet(null, $('#quick-name').value.trim());
});

document.querySelectorAll('.chip').forEach((chip) => chip.addEventListener('click', () => {
  state.filter = chip.dataset.filter;
  renderList();
}));

document.querySelectorAll('.tab').forEach((tab) => tab.addEventListener('click', () => {
  state.view = tab.dataset.view;
  render();
}));

$('#items').addEventListener('change', (e) => {
  if (e.target.matches('input[type=checkbox]')) {
    toggleBought(e.target.closest('.item').dataset.id, e.target.checked);
  }
});

$('#items').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const id = btn.closest('.item').dataset.id;
  if (btn.dataset.action === 'edit') openSheet(state.items.find((i) => i.id === id));
  if (btn.dataset.action === 'delete') removeItem(id);
});

$('#cats').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-cat]');
  if (!btn) return;
  state.category = btn.dataset.cat || null;
  state.filter = 'all';
  state.view = 'list';
  render();
});

$('#cat-filter-clear').onclick = () => { state.category = null; renderList(); };

$('#clear-bought').onclick = async () => {
  const bought = state.items.filter((i) => i.bought);
  await db.clearBought(bought.map((i) => i.id));
  await reload();
  toast(`Убрано купленных: ${bought.length}`, async () => {
    await Promise.all(bought.map((i) => db.putItem(i)));
    await reload();
  });
};

/* ---------- online / offline ---------- */

function updateNetwork() {
  const online = navigator.onLine;
  const net = $('#net');
  net.classList.toggle('is-offline', !online);
  net.querySelector('span').textContent = online ? 'Онлайн' : 'Офлайн';
  $('#offline-banner').hidden = online;
}
window.addEventListener('online', updateNetwork);
window.addEventListener('offline', updateNetwork);

/* ---------- install prompt ---------- */

let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  $('#install').hidden = false;
});
$('#install').onclick = async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  $('#install').hidden = true;
};
window.addEventListener('appinstalled', () => { $('#install').hidden = true; toast('Приложение установлено'); });

/* ---------- start ---------- */

updateNetwork();
seedIfFirstRun().then(reload).catch((err) => {
  console.error(err);
  toast('Не удалось открыть хранилище браузера');
});
