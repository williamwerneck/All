// Pure item-domain helpers. Keep business rules out of screen components.
import { getItemDateValues, normalizeItemDates } from './dateEntry.js';

export function createBlankItem() {
  return {
    id: String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8),
    organizationId: 'org-personal',
    name: '',
    category: 'Geral',
    quantity: '1',
    unit: 'unidade',
    location: '',
    date: '',
    dates: [],
    folderIds: [],
    notes: '',
    image: null,
    images: [],
  };
}

export function normalizeItem(item) {
  const normalized = normalizeItemDates(item || {});
  return {
    ...normalized,
    organizationId: normalized.organizationId || 'org-personal',
    folderIds: Array.isArray(normalized.folderIds) ? [...new Set(normalized.folderIds)] : [],
    images: Array.isArray(normalized.images) && normalized.images.length
      ? [...new Set(normalized.images.filter(uri => typeof uri === 'string' && uri))]
      : (normalized.image ? [normalized.image] : []),
    image: (Array.isArray(normalized.images) && normalized.images.length
      ? normalized.images[0]
      : normalized.image) || null,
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
    .map(normalizeItem)
    .filter(item => getItemDateValues(item).length > 0)
    .slice()
    .sort((a, b) => {
      const aDate = getItemDateValues(a).sort()[0];
      const bDate = getItemDateValues(b).sort()[0];
      return aDate.localeCompare(bDate);
    });
}
