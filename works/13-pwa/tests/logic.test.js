import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateItem, createItem, filterItems, countStats, groupByCategory, plural } from '../js/logic.js';

const base = { name: 'Молоко', qty: '2', unit: 'шт.', category: 'dairy' };

test('valid item has no errors', () => {
  assert.deepEqual(validateItem(base), {});
});

test('empty name, zero quantity and unknown category are rejected', () => {
  const errors = validateItem({ name: ' ', qty: '0', unit: 'шт.', category: 'cars' });
  assert.ok(errors.name);
  assert.ok(errors.qty);
  assert.ok(errors.category);
});

test('decimal comma is accepted for quantity', () => {
  assert.equal(createItem({ ...base, qty: '1,5' }).qty, 1.5);
});

test('filter and counters', () => {
  const items = [
    createItem({ ...base, name: 'Молоко' }, 1),
    createItem({ ...base, name: 'Хлеб', category: 'bakery', bought: true }, 2),
    createItem({ ...base, name: 'Сыр' }, 3),
  ];
  assert.equal(filterItems(items, { filter: 'todo' }).length, 2);
  assert.equal(filterItems(items, { filter: 'done' })[0].name, 'Хлеб');
  assert.equal(filterItems(items, { category: 'dairy', query: 'сыр' }).length, 1);
  assert.deepEqual(countStats(items), { total: 3, bought: 1, left: 2, percent: 33 });
  assert.equal(groupByCategory(items)[0].id, 'dairy');
});

test('russian plural forms', () => {
  assert.equal(plural(1, 'товар', 'товара', 'товаров'), 'товар');
  assert.equal(plural(3, 'товар', 'товара', 'товаров'), 'товара');
  assert.equal(plural(11, 'товар', 'товара', 'товаров'), 'товаров');
});
