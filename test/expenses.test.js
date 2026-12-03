import test from 'node:test';
import assert from 'node:assert/strict';
import { parseExpense } from '../lib/expenses.js';

test('parses category, qty, amount, note', () => {
  assert.deepEqual(parseExpense('плед 10 шт 450'), { amount: 450, qty: 10, category: 'blanket', note: '' });
  const p = parseExpense('продукты 1200 гречка, масло, чай');
  assert.equal(p.category, 'food'); assert.equal(p.amount, 1200); assert.equal(p.qty, 0);
  assert.equal(parseExpense('гигиена 25шт 380,50').amount, 380.5);
  assert.equal(parseExpense('гигиена 25шт 380,50').qty, 25);
  assert.equal(parseExpense('праздник 300 ₾ мандарины').amount, 300);
});
test('errors', () => {
  assert.equal(parseExpense('плед').error, 'amount');
  assert.equal(parseExpense('что-то 300').error, 'category');
});
