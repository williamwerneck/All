/**
 * Pure item operations. Keeping these transformations outside the UI makes
 * the data rules reusable by screens, reports and future organization scopes.
 */
export function upsertItem(items, item) {
  const exists = items.some(current => current.id === item.id);
  return exists
    ? items.map(current => current.id === item.id ? item : current)
    : [item, ...items];
}

export function removeItemById(items, id) {
  return items.filter(item => item.id !== id);
}

export function filterItems(items, query) {
  const normalized = String(query || '').trim().toLowerCase();
  if (!normalized) return items;
  return items.filter(item =>
    [item.name, item.category, item.location]
      .some(value => String(value || '').toLowerCase().includes(normalized))
  );
}
