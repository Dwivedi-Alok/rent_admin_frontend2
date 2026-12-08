import dayjs from 'dayjs';

export const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export function getMonthName(monthNum) {
  const found = MONTHS.find((m) => m.value === Number(monthNum));
  return found ? found.label : String(monthNum);
}

export function formatMonthYear(monthNum, yearNum) {
  return `${getMonthName(monthNum)} ${yearNum}`;
}

export function formatINR(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatNumber(num) {
  return Number(num || 0).toLocaleString('en-IN');
}

export function formatDate(dateInput) {
  if (!dateInput) return '—';
  return dayjs(dateInput).format('DD MMM YYYY');
}

export function formatWhatsAppNumber(mobileNumber) {
  const digits = String(mobileNumber || '').replace(/\D/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

export function buildWhatsAppBillMessage(bill, paymentNote) {
  const monthLabel = formatMonthYear(bill.billingMonth, bill.billingYear);
  const tenantName = bill.tenantNameSnapshot || bill.tenantId?.tenantName || 'Kirayedar';
  const propertyNumber = bill.propertyNumberSnapshot || bill.tenantId?.propertyNumber || '';
  const noteLine = paymentNote || 'Kripya samay par kiraya jama karein.';

  const lines = [
    'NAMASTE 🙏',
    '',
    `Tenant: ${tenantName}${propertyNumber ? ` (${propertyNumber})` : ''}`,
    `Aapka ${monthLabel} ka kiraya:`,
    '',
    `🏠 Makan Ka Kiraya: ${formatINR(bill.fixedRent)}`,
    '',
    '⚡ Bijli Ka Hisab:',
    `Pichhli Reading: ${formatNumber(bill.previousMeterReading)}`,
    `Is Mahine Ki Reading: ${formatNumber(bill.currentMeterReading)}`,
    `Kul Bijli Khapat: ${formatNumber(bill.unitsConsumed)} Unit`,
    `Rate: ${formatINR(bill.electricityRate)} / Unit`,
    `Bijli Ka Bill: ${formatINR(bill.electricityCharges)}`,
    '',
    `💧 Paani Ka Bill: ${formatINR(bill.waterCharges)}`,
    '',
    '----------------------',
    '',
    `💰 KUL DEY RAKAM: ${formatINR(bill.totalAmount)}`,
    '',
    noteLine,
    '',
    'Dhanyavaad 🙏',
  ];

  return lines.join('\n');
}

export function buildWhatsAppBillUrl(bill, paymentNote) {
  const mobile = bill.mobileNumberSnapshot || bill.tenantId?.mobileNumber || '';
  const waNumber = formatWhatsAppNumber(mobile);
  const message = buildWhatsAppBillMessage(bill, paymentNote);
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
}
