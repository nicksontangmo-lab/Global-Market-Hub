import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCommission, commissionDueDate } from '../src/utils/commission.js';

test('calculates percentage commission and seller net', () => {
  assert.deepEqual(calculateCommission(1000, 'percentage', 10), { amount: 100, sellerNet: 900 });
});

test('calculates fixed commission and seller net', () => {
  assert.deepEqual(calculateCommission(1000, 'fixed', 125), { amount: 125, sellerNet: 875 });
});

test('sets exactly 48 hours commission deadline', () => {
  const saleDate = new Date('2026-01-01T12:00:00.000Z');
  assert.equal(commissionDueDate(saleDate).toISOString(), '2026-01-03T12:00:00.000Z');
});
