// Pure item-domain helpers. Keep business rules out of screen components.
export function createBlankItem() {
  return {
    id: String(Date.now()),
    name: '',
    category: 'Geral',
    quantity: '1',
    unit: 'unidade',
    location: '',
    date: '',
    notes: '',
    image: null,
  };
}

export function isValidISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

export function getUpcomingItems(items) {
  return items
    .filter(item => Boolean(item.date))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));
}
