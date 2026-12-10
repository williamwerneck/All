import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getNextOccurrenceDate, isOccurrenceCompleted } from '../domain/dateEntry';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const CHANNEL_ID = 'all-reminders';
// Keep a safety margin below iOS' pending-notification ceiling.
const MAX_PENDING_REMINDERS = 60;
let reminderQueue = Promise.resolve();
let androidChannelReady = false;
let activeChannelId = 'all-reminders-sound';

function enqueueReminderTask(task) {
  const result = reminderQueue.then(task, task);
  reminderQueue = result.catch(() => {});
  return result;
}

function permissionIsAllowed(permission) {
  const androidImportance = Number(permission?.android?.importance);
  const androidNotificationsEnabled = Platform.OS === 'android'
    && Number.isFinite(androidImportance)
    && androidImportance > Notifications.AndroidImportance.NONE;

  return Boolean(
    permission?.granted
    || permission?.status === 'granted'
    || androidNotificationsEnabled
    || permission?.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
    || permission?.ios?.status === Notifications.IosAuthorizationStatus.AUTHORIZED
  );
}

async function ensureAndroidChannel(soundEnabled = true) {
  if (Platform.OS !== 'android') return;
  activeChannelId = soundEnabled ? 'all-reminders-sound' : 'all-reminders-silent';
  try {
    await Notifications.setNotificationChannelAsync(activeChannelId, {
      name: soundEnabled ? 'Lembretes do ALL (com som)' : 'Lembretes do ALL (silenciosos)',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: soundEnabled ? [0, 250, 250, 250] : [],
      sound: soundEnabled ? 'default' : null,
      lightColor: '#7650A8',
    });
    androidChannelReady = true;
  } catch (error) {
    androidChannelReady = false;
    console.warn('[ALL] Falha ao criar canal personalizado; usando canal padrão:', error?.message || String(error));
  }
}

export async function requestReminderPermission(soundEnabled = true) {
  await ensureAndroidChannel(soundEnabled);
  let permission = await Notifications.getPermissionsAsync();
  if (!permissionIsAllowed(permission)) {
    permission = await Notifications.requestPermissionsAsync();
  }
  return permissionIsAllowed(permission);
}

function getReminderDate(entry, occurrenceDate = entry.date) {
  const [year, month, day] = String(occurrenceDate || '').split('-').map(Number);
  const [hour, minute] = String(entry.reminder?.time || '09:00').split(':').map(Number);
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  date.setDate(date.getDate() - Number(entry.reminder?.daysBefore || 0));
  return date;
}

async function cancelItemRemindersNow(itemId) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const matching = scheduled.filter(notification =>
    notification.content?.data?.itemId === itemId
  );
  await Promise.all(matching.map(notification =>
    Notifications.cancelScheduledNotificationAsync(notification.identifier)
  ));
  return matching.length;
}

export function cancelItemReminders(itemId) {
  return enqueueReminderTask(() => cancelItemRemindersNow(itemId));
}

async function syncItemRemindersNow(item, { requestPermission = false, soundEnabled = true } = {}) {
  await ensureAndroidChannel(soundEnabled);
  await cancelItemRemindersNow(item.id);
  const entries = (item.dates || []).filter(entry =>
    entry.date && entry.reminder?.enabled && !entry.completed
  );
  if (!entries.length) return { status: 'no-reminders', scheduled: 0 };

  const permissionAllowed = requestPermission
    ? await requestReminderPermission(soundEnabled)
    : permissionIsAllowed(await Notifications.getPermissionsAsync());
  if (!permissionAllowed) return { status: 'permission-denied', scheduled: 0 };

  const alreadyScheduled = await Notifications.getAllScheduledNotificationsAsync();
  let remaining = Math.max(0, MAX_PENDING_REMINDERS - alreadyScheduled.length);
  let scheduled = 0;
  let failed = 0;
  let lastError = null;
  let limited = false;

  for (const entry of entries) {
    const timeValue = String(entry.reminder?.time || '09:00');
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(timeValue)) continue;

    const occurrences = [];
    let occurrenceDate = entry.date;
    let guard = 0;
    while (occurrenceDate && occurrences.length < (entry.recurrence?.frequency ? 6 : 1) && guard < 5000) {
      if ((!entry.recurrence?.endDate || occurrenceDate <= entry.recurrence.endDate)
        && !isOccurrenceCompleted(entry, occurrenceDate)) {
        const reminderDate = getReminderDate(entry, occurrenceDate);
        if (!Number.isNaN(reminderDate.getTime()) && reminderDate.getTime() > Date.now()) {
          occurrences.push({ occurrenceDate, reminderDate });
        }
      }
      if (!entry.recurrence?.frequency) break;
      occurrenceDate = getNextOccurrenceDate(entry, new Date(occurrenceDate + 'T00:00:00'));
      guard += 1;
    }

    for (const occurrence of occurrences) {
      if (remaining <= 0) {
        limited = true;
        break;
      }
      const title = entry.label || item.name || 'Lembrete do ALL';
      const typeLabel = entry.type === 'validity' ? 'Validade'
        : entry.type === 'warranty' ? 'Garantia'
        : entry.type === 'replenishment' ? 'Reposição'
        : entry.type === 'appointment' ? 'Compromisso'
        : 'Lembrete';
      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: typeLabel + ': ' + title,
            body: 'Data prevista: ' + occurrence.occurrenceDate.split('-').reverse().join('/'),
            data: { itemId: item.id, entryId: entry.id, occurrenceDate: occurrence.occurrenceDate, organizationId: item.organizationId },
            sound: soundEnabled,
          },
          trigger: Platform.OS === 'android'
            ? {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: occurrence.reminderDate,
                ...(androidChannelReady ? { channelId: activeChannelId } : {}),
              }
            : { type: Notifications.SchedulableTriggerInputTypes.DATE, date: occurrence.reminderDate },
        });
        scheduled += 1;
        remaining -= 1;
      } catch (error) {
        failed += 1;
        lastError = error?.message || String(error);
        console.warn('[ALL] Falha ao agendar notificação local:', lastError, {
          platform: Platform.OS,
          itemId: item.id,
          entryId: entry.id,
          occurrenceDate: occurrence.occurrenceDate,
        });
      }
    }
    if (limited) break;
  }

  return {
    status: failed > 0 ? (scheduled > 0 ? 'partial' : 'error') : limited ? 'limit-reached' : 'scheduled',
    scheduled,
    failed,
    limited,
    errorMessage: lastError,
  };
}

export function syncItemReminders(item, options = {}) {
  return enqueueReminderTask(() => syncItemRemindersNow(item, options));
}

async function cancelAllItemRemindersNow() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const matching = scheduled.filter(notification => notification.content?.data?.itemId);
  await Promise.all(matching.map(notification =>
    Notifications.cancelScheduledNotificationAsync(notification.identifier)
  ));
  return matching.length;
}

function collectItemReminderCandidates(item) {
  const candidates = [];
  const entries = (item.dates || []).filter(entry =>
    entry.date && entry.reminder?.enabled && !entry.completed
  );

  for (const entry of entries) {
    const timeValue = String(entry.reminder?.time || '09:00');
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(timeValue)) continue;

    let occurrenceDate = entry.date;
    let added = 0;
    let guard = 0;
    const maxOccurrences = entry.recurrence?.frequency ? 6 : 1;

    while (occurrenceDate && added < maxOccurrences && guard < 5000) {
      if ((!entry.recurrence?.endDate || occurrenceDate <= entry.recurrence.endDate)
        && !isOccurrenceCompleted(entry, occurrenceDate)) {
        const reminderDate = getReminderDate(entry, occurrenceDate);
        if (!Number.isNaN(reminderDate.getTime()) && reminderDate.getTime() > Date.now()) {
          candidates.push({ item, entry, occurrenceDate, reminderDate });
          added += 1;
        }
      }
      if (!entry.recurrence?.frequency) break;
      occurrenceDate = getNextOccurrenceDate(entry, new Date(occurrenceDate + 'T00:00:00'));
      guard += 1;
    }
  }
  return candidates;
}

function reminderContent(candidate, soundEnabled = true) {
  const { item, entry, occurrenceDate } = candidate;
  const title = entry.label || item.name || 'Lembrete do ALL';
  const typeLabel = entry.type === 'validity' ? 'Validade'
    : entry.type === 'warranty' ? 'Garantia'
    : entry.type === 'replenishment' ? 'Reposição'
    : entry.type === 'appointment' ? 'Compromisso'
    : 'Lembrete';
  return {
    title: typeLabel + ': ' + title,
    body: 'Data prevista: ' + occurrenceDate.split('-').reverse().join('/'),
    data: {
      itemId: item.id,
      entryId: entry.id,
      occurrenceDate,
      organizationId: item.organizationId,
    },
    sound: soundEnabled,
  };
}

// Plan all local reminders together so recurring entries cannot occupy the
// device's entire pending-notification allowance before nearer one-off events.
export function syncAllItemReminders(items, { requestPermission = false, soundEnabled = true } = {}) {
  return enqueueReminderTask(async () => {
    await ensureAndroidChannel(soundEnabled);
    await cancelAllItemRemindersNow();
    const candidates = (items || []).flatMap(collectItemReminderCandidates)
      .sort((a, b) => a.reminderDate.getTime() - b.reminderDate.getTime());

    const enabledEntries = (items || []).flatMap(item =>
      (item.dates || []).filter(entry => entry.reminder?.enabled).map(entry => ({
        itemId: item.id,
        entryId: entry.id,
        date: entry.date,
        time: entry.reminder?.time || '09:00',
      }))
    );

    if (!candidates.length) {
      const diagnostic = {
        platform: Platform.OS,
        enabledEntries,
        candidateCount: 0,
        reason: enabledEntries.length ? 'no-future-valid-occurrences' : 'no-enabled-reminders',
      };
      console.info('[ALL][REMINDERS] Nenhuma notificação elegível:', diagnostic);
      return {
        status: enabledEntries.length ? 'no-future-occurrences' : 'no-reminders',
        scheduled: 0, failed: 0, limited: false, byItem: {}, diagnostic,
      };
    }

    const permissionBefore = await Notifications.getPermissionsAsync();
    const permissionAllowed = requestPermission
      ? await requestReminderPermission(soundEnabled)
      : permissionIsAllowed(permissionBefore);
    const permissionAfter = await Notifications.getPermissionsAsync();
    const channelSnapshot = {
      androidChannelReady,
      channelId: activeChannelId,
      permissionBefore,
      permissionAfter,
      permissionAllowed,
    };
    console.info('[ALL][REMINDERS] Diagnóstico antes do agendamento:', {
      platform: Platform.OS,
      enabledEntries,
      candidateCount: candidates.length,
      firstDueAt: candidates[0]?.reminderDate?.toISOString?.() || null,
      channel: channelSnapshot,
    });

    if (!permissionAllowed) {
      const byItem = {};
      candidates.forEach(candidate => {
        byItem[candidate.item.id] = { status: 'permission-denied', scheduled: 0, failed: 0, limited: false };
      });
      return { status: 'permission-denied', scheduled: 0, failed: 0, limited: false, byItem, diagnostic: { platform: Platform.OS, enabledEntries, candidateCount: candidates.length, channel: channelSnapshot } };
    }

    const alreadyScheduled = await Notifications.getAllScheduledNotificationsAsync();
    let remaining = Math.max(0, MAX_PENDING_REMINDERS - alreadyScheduled.length);
    let scheduled = 0;
    let failed = 0;
    let limited = false;
    let lastError = null;
    const byItem = {};

    for (const candidate of candidates) {
      const itemId = candidate.item.id;
      if (!byItem[itemId]) byItem[itemId] = { status: 'scheduled', scheduled: 0, failed: 0, limited: false };

      if (remaining <= 0) {
        limited = true;
        byItem[itemId].limited = true;
        byItem[itemId].status = byItem[itemId].scheduled > 0 ? 'partial' : 'limit-reached';
        continue;
      }

      try {
        await Notifications.scheduleNotificationAsync({
          content: reminderContent(candidate, soundEnabled),
          trigger: Platform.OS === 'android'
            ? {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: candidate.reminderDate,
                ...(androidChannelReady ? { channelId: CHANNEL_ID } : {}),
              }
            : { type: Notifications.SchedulableTriggerInputTypes.DATE, date: candidate.reminderDate },
        });
        scheduled += 1;
        remaining -= 1;
        byItem[itemId].scheduled += 1;
      } catch (error) {
        failed += 1;
        byItem[itemId].failed += 1;
        byItem[itemId].status = byItem[itemId].scheduled > 0 ? 'partial' : 'error';
        lastError = error?.message || String(error);
        console.warn('[ALL] Falha ao agendar notificação local:', lastError, {
          platform: Platform.OS, itemId, entryId: candidate.entry.id,
          occurrenceDate: candidate.occurrenceDate,
        });
      }
    }

    Object.values(byItem).forEach(result => {
      if (result.failed > 0) result.status = result.scheduled > 0 ? 'partial' : 'error';
      else if (result.limited) result.status = result.scheduled > 0 ? 'partial' : 'limit-reached';
      else result.status = 'scheduled';
    });

    const afterSchedule = await Notifications.getAllScheduledNotificationsAsync();
    const diagnostic = {
      platform: Platform.OS,
      enabledEntries,
      candidateCount: candidates.length,
      scheduledThisRun: scheduled,
      failedThisRun: failed,
      pendingNotificationsAfterRun: afterSchedule.length,
      channel: channelSnapshot,
      lastError,
    };
    console.info('[ALL][REMINDERS] Resultado do agendamento:', diagnostic);
    return {
      status: failed > 0 ? (scheduled > 0 ? 'partial' : 'error') : limited ? 'limit-reached' : 'scheduled',
      scheduled, failed, limited, errorMessage: lastError, byItem, diagnostic,
    };
  });
}

