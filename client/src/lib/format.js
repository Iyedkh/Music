const formatters = new Map();

export function formatPrice(cents, currency = 'EUR') {
  if (!formatters.has(currency)) {
    formatters.set(
      currency,
      new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }),
    );
  }
  return formatters.get(currency).format(cents / 100);
}
