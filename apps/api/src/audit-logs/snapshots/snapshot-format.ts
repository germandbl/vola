const LIST_SEPARATOR = ' · ';

export function formatMoney(amount: number, currency: string | null): string {
  const formattedAmount = amount.toFixed(2);
  if (!currency) return formattedAmount;
  return `${currency} ${formattedAmount}`;
}

export function joinList(values: string[]): string {
  if (values.length === 0) return '—';
  return values.join(LIST_SEPARATOR);
}
