import { describe, expect, it } from 'vitest';

import {
  getOrderStatusBadge,
  getOrderStatusLabel,
} from '../src/lib/orderStatus.js';

const t = (key) => key;

describe('order status', () => {
  it('returns label', () => {
    expect(getOrderStatusLabel(t, 'completed')).toBe('statuses.order.completed');
  });

  it('returns badge', () => {
    expect(getOrderStatusBadge('completed')).toBe('badge--primary');
  });
});