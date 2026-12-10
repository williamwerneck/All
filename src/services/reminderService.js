import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const CHANNEL_ID = 'all-reminders';

export async function requestReminderPermission() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Lembretes do ALL',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#7650A8',
    });
  }

  let permission = await Notifications.getPermissionsAsync();
  const iosAllowed = permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
    || permission.ios?.status === Notifications.IosAuthorizationStatus.AUTHORIZED;
  if (!permission.granted && !iosAllowed) {
    permission = await Notifications.requestPermissionsAsync();
  }
  return permission.granted
    || permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
    || permission.ios?.status === Notifications.IosAuthorizationStatus.AUTHORIZED;
}

function getReminderDate(entry) {
  const [year, month, day] = String(entry.date || '').split('-').map(Number);
  const [hour, minute] = String(entry.reminder?.time || '09:00').split(':').map(Number);
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  date.setDate(date.getDate() - Number(entry.reminder?.daysBefore || 0));
  return date;
}

export async function cancelItemReminders(itemId) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const matching = scheduled.filter(notification =>
    notification.content?.data?.itemId === itemId
  );
  await Promise.all(matching.map(notification =>
    Notifications.cancelScheduledNotificationAsync(notification.identifier)
  ));
  return matching.length;
}

export async function syncItemReminders(item, { requestPermission = false } = {}) {
  await cancelItemReminders(item.id);
  const entries = (item.dates || []).filter(entry =>
    entry.date && entry.reminder?.enabled && !entry.completed
  );
  if (!entries.length) return { status: 'no-reminders', scheduled: 0 };

  const allowed = requestPermission
    ? await requestReminderPermission()
    : (await Notifications.getPermissionsAsync()).granted;
  if (!allowed) return { status: 'permission-denied', scheduled: 0 };

  let scheduled = 0;
  for (const entry of entries) {
    const timeValue = String(entry.reminder?.time || '09:00');
    if (!/^(?:[01]\\d|2[0-3]):[0-5]\\d$/.test(timeValue)) continue;
    const date = getReminderDate(entry);
    if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) continue;
    const title = entry.label || item.name || 'Lembrete do ALL';
    const typeLabel = entry.type === 'validity' ? 'Validade'
      : entry.type === 'warranty' ? 'Garantia'
      : entry.type === 'replenishment' ? 'Reposição'
      : entry.type === 'appointment' ? 'Compromisso'
      : 'Lembrete';
    await Notifications.scheduleNotificationAsync({
      content: {
        title: typeLabel + ': ' + title,
        body: 'Data prevista: ' + entry.date.split('-').reverse().join('/'),
        data: { itemId: item.id, entryId: entry.id, organizationId: item.organizationId },
        sound: true,
      },
      trigger: Platform.OS === 'android'
        ? { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL_ID }
        : { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
    });
    scheduled += 1;
  }
  return { status: 'scheduled', scheduled };
}
