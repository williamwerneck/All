import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDateForInput, parseDateInput } from '../src/domain/dateFormat.js';
import { normalizeItem } from '../src/domain/item.js';
import {
  RECURRENCE_TYPES,
  getNextOccurrenceDate,
  isOccurrenceCompleted,
  setDateEntryOccurrenceCompleted,
  normalizeItemDates,
} from '../src/domain/dateEntry.js';

test('formata ISO como DD/MM/AAAA', () => {
  assert.equal(formatDateForInput('2026-12-31'), '31/12/2026');
});

test('converte data brasileira para ISO e mantém ISO legado', () => {
  assert.equal(parseDateInput('31/12/2026'), '2026-12-31');
  assert.equal(parseDateInput('2026-12-31'), '2026-12-31');
});

test('aceita vazio e rejeita datas impossíveis ou formatos incompletos', () => {
  assert.equal(parseDateInput(''), '');
  assert.equal(parseDateInput('31/02/2026'), null);
  assert.equal(parseDateInput('2026-02-31'), null);
  assert.equal(parseDateInput('1/2/2026'), null);
});

test('calcula a próxima ocorrência semanal', () => {
  const entry = { date: '2026-12-01', recurrence: { frequency: RECURRENCE_TYPES.WEEKLY } };
  assert.equal(getNextOccurrenceDate(entry, new Date(2026, 11, 1)), '2026-12-08');
});

test('recorrência mensal preserva o último dia válido do mês', () => {
  const entry = { date: '2026-01-31', recurrence: { frequency: RECURRENCE_TYPES.MONTHLY } };
  assert.equal(getNextOccurrenceDate(entry, new Date(2026, 0, 31)), '2026-02-28');
});

test('recorrência anual trata 29 de fevereiro em ano comum', () => {
  const entry = { date: '2024-02-29', recurrence: { frequency: RECURRENCE_TYPES.YEARLY } };
  assert.equal(getNextOccurrenceDate(entry, new Date(2024, 1, 29)), '2025-02-28');
});

test('não calcula ocorrência posterior à data final', () => {
  const entry = {
    date: '2026-12-01',
    recurrence: { frequency: RECURRENCE_TYPES.WEEKLY, endDate: '2026-12-08' },
  };
  assert.equal(getNextOccurrenceDate(entry, new Date(2026, 11, 8)), null);
});

test('conclusão de recorrência é independente por ocorrência', () => {
  const item = {
    id: 'item-1',
    dates: [{
      id: 'date-1',
      date: '2026-12-01',
      recurrence: { frequency: RECURRENCE_TYPES.WEEKLY },
      completedDates: [],
    }],
  };
  const completed = setDateEntryOccurrenceCompleted(item, 'date-1', '2026-12-08', true);
  const entry = completed.dates[0];
  assert.equal(isOccurrenceCompleted(entry, '2026-12-08'), true);
  assert.equal(isOccurrenceCompleted(entry, '2026-12-15'), false);
  const reopened = setDateEntryOccurrenceCompleted(completed, 'date-1', '2026-12-08', false);
  assert.deepEqual(reopened.dates[0].completedDates, []);
});


test('normaliza datas brasileiras antigas ao carregar itens', () => {
  const item = normalizeItemDates({
    id: 'legacy-1',
    date: '03/02/2027',
    dates: [{
      id: 'date-legacy',
      date: '03/02/2027',
      recurrence: { frequency: RECURRENCE_TYPES.MONTHLY, endDate: '03/05/2027' },
      completedDates: ['03/03/2027'],
    }],
  });
  assert.equal(item.date, '2027-02-03');
  assert.equal(item.dates[0].date, '2027-02-03');
  assert.equal(item.dates[0].recurrence.endDate, '2027-05-03');
  assert.deepEqual(item.dates[0].completedDates, ['2027-03-03']);
});

test('mantém datas ISO já existentes durante a normalização', () => {
  const item = normalizeItemDates({ id: 'iso-1', dates: [{ id: 'd1', date: '2027-02-03' }] });
  assert.equal(item.dates[0].date, '2027-02-03');
});


test('normaliza e preserva várias fotos, mantendo a primeira como capa', () => {
  const item = normalizeItem({
    id: 'photos-1',
    images: ['file:///foto-1.jpg', 'file:///foto-2.jpg'],
  });
  assert.deepEqual(item.images, ['file:///foto-1.jpg', 'file:///foto-2.jpg']);
  assert.equal(item.image, 'file:///foto-1.jpg');
});

test('migra item antigo com uma foto para a galeria sem perder a imagem', () => {
  const item = normalizeItem({ id: 'photo-legacy', image: 'file:///antiga.jpg' });
  assert.deepEqual(item.images, ['file:///antiga.jpg']);
  assert.equal(item.image, 'file:///antiga.jpg');
});
