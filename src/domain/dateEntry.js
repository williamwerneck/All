import { parseDateInput } from './dateFormat.js';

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

export const RECURRENCE_TYPES = Object.freeze({
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  YEARLY: 'yearly',
});

export const RECURRENCE_LABELS = Object.freeze({
  [RECURRENCE_TYPES.DAILY]: 'Diária',
  [RECURRENCE_TYPES.WEEKLY]: 'Semanal',
  [RECURRENCE_TYPES.MONTHLY]: 'Mensal',
  [RECURRENCE_TYPES.YEARLY]: 'Anual',
});

export function createDateEntry(overrides = {}) {
  return {
    id: String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8),
    type: DATE_TYPES.VALIDITY,
    label: '',
    date: '',
    reminder: { enabled: false, time: '09:00', daysBefore: 0 },
    completed: false,
    completedDates: [],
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
      completedDates: [],
      recurrence: null,
    }];
  }
  return [];
}

function normalizeDateValue(value) {
  if (typeof value !== 'string' || !value) return value || '';
  return parseDateInput(value) || value;
}

export function normalizeItemDates(item) {
  const dates = getItemDateEntries(item).filter(entry =>
    entry && typeof entry.date === 'string' && entry.date.length > 0
  ).map(entry => ({
    ...entry,
    date: normalizeDateValue(entry.date),
    completedDates: Array.isArray(entry.completedDates)
      ? [...new Set(entry.completedDates.map(normalizeDateValue))]
      : [],
    recurrence: entry.recurrence ? {
      ...entry.recurrence,
      endDate: normalizeDateValue(entry.recurrence.endDate),
    } : null,
  }));
  const legacyDate = normalizeDateValue(item?.date);
  return { ...item, date: dates[0]?.date || legacyDate, dates };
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

function parseISODate(value) {
  const [year, month, day] = String(value || '').split('-').map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  date.setHours(0, 0, 0, 0);
  return date;
}

function formatISODate(date) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}

export function getNextOccurrenceDate(entry, afterDate = new Date()) {
  const recurrence = entry?.recurrence;
  const start = parseISODate(entry?.date);
  if (!start || !recurrence?.frequency) return null;
  const after = new Date(afterDate);
  after.setHours(0, 0, 0, 0);
  if (start > after) return formatISODate(start);

  const dayMs = 24 * 60 * 60 * 1000;
  const daysApart = Math.floor((after.getTime() - start.getTime()) / dayMs);
  let candidate;

  if (recurrence.frequency === RECURRENCE_TYPES.DAILY) {
    const steps = Math.floor(daysApart) + 1;
    candidate = new Date(start);
    candidate.setDate(candidate.getDate() + steps);
  } else if (recurrence.frequency === RECURRENCE_TYPES.WEEKLY) {
    const steps = Math.floor(daysApart / 7) + 1;
    candidate = new Date(start);
    candidate.setDate(candidate.getDate() + steps * 7);
  } else if (recurrence.frequency === RECURRENCE_TYPES.MONTHLY) {
    const monthsApart = (after.getFullYear() - start.getFullYear()) * 12 + after.getMonth() - start.getMonth();
    let steps = Math.max(1, monthsApart);
    const build = offset => {
      const targetMonth = new Date(start.getFullYear(), start.getMonth() + offset, 1);
      const lastDay = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0).getDate();
      return new Date(targetMonth.getFullYear(), targetMonth.getMonth(), Math.min(start.getDate(), lastDay));
    };
    candidate = build(steps);
    if (candidate <= after) candidate = build(++steps);
  } else if (recurrence.frequency === RECURRENCE_TYPES.YEARLY) {
    let steps = Math.max(1, after.getFullYear() - start.getFullYear());
    const build = offset => {
      const year = start.getFullYear() + offset;
      const lastDay = new Date(year, start.getMonth() + 1, 0).getDate();
      return new Date(year, start.getMonth(), Math.min(start.getDate(), lastDay));
    };
    candidate = build(steps);
    if (candidate <= after) candidate = build(++steps);
  } else return null;

  const result = formatISODate(candidate);
  if (recurrence.endDate && result > recurrence.endDate) return null;
  return result;
}

export function isOccurrenceCompleted(entry, occurrenceDate) {
  if (!entry?.recurrence && occurrenceDate === entry?.date) return Boolean(entry.completed);
  return Array.isArray(entry?.completedDates) && entry.completedDates.includes(occurrenceDate);
}

export function setDateEntryOccurrenceCompleted(item, entryId, occurrenceDate, completed) {
  const entries = getItemDateEntries(item).map(entry => {
    if (entry.id !== entryId) return entry;
    if (!entry.recurrence && occurrenceDate === entry.date) return { ...entry, completed: Boolean(completed) };
    const current = Array.isArray(entry.completedDates) ? entry.completedDates : [];
    return {
      ...entry,
      completedDates: completed
        ? [...new Set([...current, occurrenceDate])]
        : current.filter(date => date !== occurrenceDate),
    };
  });
  return { ...item, dates: entries };
}

export function getCalendarEvents(items, rangeStart, rangeEnd) {
  const events = [];
  items.forEach(item => {
    getItemDateEntries(item).forEach(entry => {
      const start = parseISODate(entry.date);
      if (!start) return;
      if (!entry.recurrence?.frequency) {
        const date = formatISODate(start);
        if ((!rangeStart || date >= rangeStart) && (!rangeEnd || date <= rangeEnd)) {
          events.push({ item, entry, occurrenceDate: date, completed: isOccurrenceCompleted(entry, date) });
        }
        return;
      }
      const from = rangeStart || entry.date;
      const to = rangeEnd || entry.date;
      const beforeRange = rangeStart ? new Date(new Date(rangeStart + 'T00:00:00').getTime() - 86400000) : null;
      let occurrence = beforeRange ? getNextOccurrenceDate(entry, beforeRange) : entry.date;
      let guard = 0;
      while (occurrence && occurrence <= to && guard < 5000) {
        if (occurrence >= from) {
          events.push({
            item,
            entry,
            occurrenceDate: occurrence,
            completed: isOccurrenceCompleted(entry, occurrence),
          });
        }
        occurrence = getNextOccurrenceDate(entry, new Date(occurrence + 'T00:00:00'));
        guard += 1;
      }
    });
  });
  return events.sort((a, b) => {
    const byDate = a.occurrenceDate.localeCompare(b.occurrenceDate);
    if (byDate !== 0) return byDate;
    return String(a.item.name || '').localeCompare(String(b.item.name || ''), 'pt-BR');
  });
}
