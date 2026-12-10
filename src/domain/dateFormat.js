// Display and parse dates in the Brazilian day/month/year format.
// Persisted dates remain ISO (YYYY-MM-DD) for sorting and recurrence rules.
function isValidISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function formatDateForInput(value) {
  const raw = String(value || '');
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw) && isValidISODate(raw)) {
    const [year, month, day] = raw.split('-');
    return day + '/' + month + '/' + year;
  }
  return raw;
}

export function parseDateInput(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (isValidISODate(raw)) return raw;
  const match = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, day, month, year] = match;
  const iso = year + '-' + month + '-' + day;
  return isValidISODate(iso) ? iso : null;
}


// Live masks: keep only digits and insert separators while the user types.
export function formatDateTyping(value) {
  const digits = String(value || '').replace(/\\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return digits.slice(0, 2) + '/' + digits.slice(2);
  return digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4);
}

export function formatTimeTyping(value) {
  const digits = String(value || '').replace(/\\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return digits.slice(0, 2) + ':' + digits.slice(2);
}
