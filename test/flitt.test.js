import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSignature, verifySignature } from '../lib/flitt.js';

// The docs' sample hash (91ea7d…) doesn't match the sample string they show;
// we check the documented string itself: test|1000|GEL|1549901|Test payment|TestOrder2|http://myshop/callback/
test('signature string built as in Flitt docs', () => {
  const params = {
    order_id: 'TestOrder2',
    order_desc: 'Test payment',
    currency: 'GEL',
    amount: 1000,
    merchant_id: 1549901,
    server_callback_url: 'http://myshop/callback/',
  };
  assert.equal(buildSignature(params, 'test'), 'cd0edb710cbbdb6c2a4d965cdb91fdfabc343215');
});

test('verify rejects tampered amount and accepts valid', () => {
  const p = { order_id: 'bebia_1', merchant_id: '1549901', amount: '5000', currency: 'GEL', order_status: 'approved', response_signature_string: '**' };
  p.signature = buildSignature(p, 'test');
  assert.equal(verifySignature(p, 'test'), true);
  assert.equal(verifySignature({ ...p, amount: '500000' }, 'test'), false);
});
