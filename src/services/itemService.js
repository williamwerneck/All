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

function collectSearchableValues(value, result = []) {
  if (value === null || value === undefined) return result;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    result.push(String(value));
    return result;
  }
  if (Array.isArray(value)) {
    value.forEach(entry => collectSearchableValues(entry, result));
    return result;
  }
  if (typeof value === 'object') {
    Object.entries(value).forEach(([key, entry]) => {
      if (['id', 'image', 'uri', 'photo', 'photos', 'createdAt', 'updatedAt'].includes(key)) return;
      collectSearchableValues(entry, result);
    });
  }
  return result;
}

export function filterItems(items, query) {
  const normalized = String(query || '').trim().toLocaleLowerCase('pt-BR');
  if (!normalized) return items;
  return items.filter(item =>
    collectSearchableValues(item).some(value => value.toLocaleLowerCase('pt-BR').includes(normalized))
  );
}
