const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

export function formatINR(amount) {
  const safe = Math.max(0, Math.round(Number(amount) || 0));
  return `₹${inrFormatter.format(safe)}`;
}

export function detectCardBrand(rawNumber) {
  const digits = String(rawNumber || '').replace(/\D/g, '');
  if (!digits) return null;
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) {
    return 'Mastercard';
  }
  if (/^(60|65|81|82|508)/.test(digits)) return 'RuPay';
  return null;
}

export function formatCardNumber(rawNumber) {
  const digits = String(rawNumber || '')
    .replace(/\D/g, '')
    .slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatExpiry(rawExpiry) {
  const digits = String(rawExpiry || '')
    .replace(/\D/g, '')
    .slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function isValidUpiId(upi) {
  return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,32}$/.test(String(upi || '').trim());
}

export function isValidCardNumber(rawNumber) {
  const digits = String(rawNumber || '').replace(/\D/g, '');
  return digits.length >= 15 && digits.length <= 16;
}

export function isValidExpiry(mmYY) {
  const match = /^(\d{2})\/(\d{2})$/.exec(String(mmYY || '').trim());
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

export function isValidCvv(cvv) {
  return /^\d{3,4}$/.test(String(cvv || '').trim());
}
