// Pure list logic: no DOM, no storage. Covered by tests/logic.test.js.

export const CATEGORIES = [
  { id: 'veg', title: 'Овощи', icon: '🥕' },
  { id: 'fruit', title: 'Фрукты', icon: '🍎' },
  { id: 'dairy', title: 'Молочные', icon: '🥛' },
  { id: 'meat', title: 'Мясо и рыба', icon: '🥩' },
  { id: 'bakery', title: 'Бакалея', icon: '🍞' },
  { id: 'drinks', title: 'Напитки', icon: '🧃' },
  { id: 'home', title: 'Для дома', icon: '🧽' },
  { id: 'other', title: 'Другое', icon: '🛒' },
];

export const UNITS = ['шт.', 'кг', 'г', 'л', 'уп.'];

export const FILTERS = {
  all: () => true,
  todo: (item) => !item.bought,
  done: (item) => item.bought,
};

export function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

// Returns an object with field -> message; empty object means the data is valid.
export function validateItem(data) {
  const errors = {};
  const name = String(data.name ?? '').trim();
  if (name.length < 2) errors.name = 'Введите название, минимум 2 символа';
  else if (name.length > 60) errors.name = 'Не длиннее 60 символов';

  const qty = Number(String(data.qty ?? '').replace(',', '.'));
  if (!Number.isFinite(qty) || qty <= 0) errors.qty = 'Количество должно быть больше нуля';
  else if (qty > 9999) errors.qty = 'Слишком большое количество';

  if (!UNITS.includes(data.unit)) errors.unit = 'Выберите единицу';
  if (!CATEGORIES.some((c) => c.id === data.category)) errors.category = 'Выберите категорию';
  return errors;
}

export function createItem(data, now = Date.now()) {
  return {
    id: data.id ?? `${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: String(data.name).trim().replace(/\s+/g, ' '),
    qty: Number(String(data.qty).replace(',', '.')),
    unit: data.unit,
    category: data.category,
    favorite: Boolean(data.favorite),
    bought: Boolean(data.bought),
    createdAt: data.createdAt ?? now,
    updatedAt: now,
  };
}

export function filterItems(items, { filter = 'all', category = null, query = '' } = {}) {
  const q = query.trim().toLowerCase();
  return items
    .filter(FILTERS[filter] ?? FILTERS.all)
    .filter((item) => !category || item.category === category)
    .filter((item) => !q || item.name.toLowerCase().includes(q))
    .sort((a, b) => Number(a.bought) - Number(b.bought)
      || Number(b.favorite) - Number(a.favorite)
      || b.createdAt - a.createdAt);
}

export function countStats(items) {
  const bought = items.filter((i) => i.bought).length;
  const total = items.length;
  return {
    total,
    bought,
    left: total - bought,
    percent: total ? Math.round((bought / total) * 100) : 0,
  };
}

export function groupByCategory(items) {
  return CATEGORIES
    .map((c) => {
      const list = items.filter((i) => i.category === c.id);
      return { ...c, total: list.length, left: list.filter((i) => !i.bought).length };
    })
    .filter((g) => g.total > 0)
    .sort((a, b) => b.total - a.total);
}

export function formatQty(item) {
  const n = Number.isInteger(item.qty) ? item.qty : item.qty.toLocaleString('ru-RU');
  return `${n} ${item.unit}`;
}

export function plural(n, one, few, many) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}
