export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CAD' | 'AUD' | 'CHF' | 'SEK' | 'NOK' | 'DKK' | 'PLN' | 'CZK';

export const currencyOptions: Array<{ code: CurrencyCode; label: string }> = [
  { code: 'USD', label: 'US Dollar ($)' },
  { code: 'EUR', label: 'Euro (€)' },
  { code: 'GBP', label: 'British Pound (£)' },
  { code: 'JPY', label: 'Japanese Yen (¥)' },
  { code: 'CAD', label: 'Canadian Dollar (C$)' },
  { code: 'AUD', label: 'Australian Dollar (A$)' },
  { code: 'CHF', label: 'Swiss Franc (CHF)' },
  { code: 'SEK', label: 'Swedish Krona (SEK)' },
  { code: 'NOK', label: 'Norwegian Krone (NOK)' },
  { code: 'DKK', label: 'Danish Krone (DKK)' },
  { code: 'PLN', label: 'Polish Zloty (PLN)' },
  { code: 'CZK', label: 'Czech Koruna (CZK)' },
];

export const getDefaultCurrencyCode = (locale: string): CurrencyCode => {
  const normalized = locale.toLowerCase();

  if (normalized.includes('gb')) return 'GBP';
  if (normalized.includes('de') || normalized.includes('fr') || normalized.includes('it') || normalized.includes('es') || normalized.includes('nl') || normalized.includes('be') || normalized.includes('at') || normalized.includes('pt') || normalized.includes('gr') || normalized.includes('ie') || normalized.includes('lu') || normalized.includes('cy') || normalized.includes('mt')) return 'EUR';
  if (normalized.includes('jp')) return 'JPY';
  if (normalized.includes('ca')) return 'CAD';
  if (normalized.includes('au')) return 'AUD';
  if (normalized.includes('ch')) return 'CHF';
  if (normalized.includes('se')) return 'SEK';
  if (normalized.includes('no')) return 'NOK';
  if (normalized.includes('dk')) return 'DKK';
  if (normalized.includes('pl')) return 'PLN';
  if (normalized.includes('cz')) return 'CZK';

  return 'USD';
};

export const formatAmount = (amount: number, currencyCode: CurrencyCode): string => {
  const currencyFormatter = new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: currencyCode,
    maximumFractionDigits: 2,
  });

  return currencyFormatter.format(amount);
};
