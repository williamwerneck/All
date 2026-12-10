// Date-entry rules shared by item forms, calendar and reminders.
export const DATE_TYPES = Object.freeze({
  VALIDITY: 'validity',
  WARRANTY: 'warranty',
  REPLENISHMENT: 'replenishment',
  APPOINTMENT: 'appointment',
  CUSTOM: 'custom',
});

export const DATE_TYPE_LABELS = Object.freeze({
  [DATE_TYPES.VALIDITY]: 'Validade',
  [DATE_TYPES.WARRANTY]: 'Garantia',
  [DATE_TYPES.REPLENISHMENT]: 'Reposição',
  [DATE_TYPES.APPOINTMENT]: 'Compromisso',
  [DATE_TYPES.CUSTOM]: 'Personalizado',
});

export function createDateEntry(overrides = {}) {
  return {
    id: String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8),
    type: DATE_TYPES.VALIDITY,
    label: '',
    date: '',
    reminder: { enabled: false, time: '09:00', daysBefore: 0 },
    completed: false,
    recurrence: null,
    ...overrides,
  };
}

// Keep the legacy single-date field readable while new records adopt dates[].
export function getItemDateEntries(item) {
  if (Array.isArray(item?.dates) && item.dates.length) return item.dates;
  if (item?.date) {
    return [{
      id: 'legacy-' + String(item.id || 'item'),
      type: DATE_TYPES.VALIDITY,
      label: '',
      date: item.date,
      reminder: null,
      completed: false,
      recurrence: null,
    }];
  }
  return [];
}

export function normalizeItemDates(item) {
  const dates = getItemDateEntries(item).filter(entry =>
    entry && typeof entry.date === 'string' && entry.date.length > 0
  );
  return { ...item, dates };
}

export function getPrimaryItemDate(item) {
  const entries = getItemDateEntries(item);
  return entries[0]?.date || item?.date || '';
}

export function getItemDateValues(item) {
  return getItemDateEntries(item).map(entry => entry.date).filter(Boolean);
}


export function setDateEntryCompleted(item, entryId, completed) {
  const entries = getItemDateEntries(item).map(entry =>
    entry.id === entryId ? { ...entry, completed: Boolean(completed) } : entry
  );
  return { ...item, dates: entries };
}

export function getCalendarEvents(items) {
  return items.flatMap(item =>
    getItemDateEntries(item)
      .filter(entry => entry.date)
      .map(entry => ({ item, entry }))
  ).sort((a, b) => {
    const byDate = a.entry.date.localeCompare(b.entry.date);
    if (byDate !== 0) return byDate;
    return String(a.item.name || '').localeCompare(String(b.item.name || ''), 'pt-BR');
  });
}
