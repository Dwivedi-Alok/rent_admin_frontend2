import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppBillMessage,
  buildWhatsAppBillUrl,
  formatINR,
} from '../src/utils/formatters.js';

test('formatINR formats Indian rupee amounts properly', () => {
  assert.equal(formatINR(5000), '₹5,000');
  assert.equal(formatINR(6400), '₹6,400');
});

test('buildWhatsAppBillMessage and URL generate transparent Hindi/Hinglish WhatsApp link', () => {
  const bill = {
    billingMonth: 12,
    billingYear: 2026,
    tenantNameSnapshot: 'Ramesh Kumar',
    propertyNumberSnapshot: 'Room 101',
    mobileNumberSnapshot: '+919876543210',
    fixedRent: 5000,
    previousMeterReading: 12500,
    currentMeterReading: 12650,
    unitsConsumed: 150,
    electricityRate: 8,
    electricityCharges: 1200,
    waterCharges: 200,
    totalAmount: 6400,
  };

  const msg = buildWhatsAppBillMessage(bill);
  assert.match(msg, /Ramesh Kumar \(Room 101\)/);
  assert.match(msg, /December 2026/);
  assert.match(msg, /Makan Ka Kiraya: ₹5,000/);
  assert.match(msg, /Pichhli Reading: 12,500/);
  assert.match(msg, /Is Mahine Ki Reading: 12,650/);
  assert.match(msg, /Kul Bijli Khapat: 150 Unit/);
  assert.match(msg, /Bijli Ka Bill: ₹1,200/);
  assert.match(msg, /Paani Ka Bill: ₹200/);
  assert.match(msg, /KUL DEY RAKAM: ₹6,400/);

  const url = buildWhatsAppBillUrl(bill);
  assert.ok(url.startsWith('https://wa.me/919876543210?text='));
});
