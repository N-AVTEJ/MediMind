import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Medicine } from '@/types/medicine';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

const TIMING_HOURS: Record<string, number> = {
  morning: 8,
  afternoon: 13,
  evening: 18,
  night: 21,
};

export async function scheduleMedicineNotifications(medicine: Medicine): Promise<string[]> {
  if (Platform.OS === 'web') return [];
  const ids: string[] = [];
  for (const timing of medicine.timing) {
    const hour = TIMING_HOURS[timing];
    if (hour === undefined) continue;
    try {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: `\u{1F48A} Time for ${medicine.name}`,
          body: `${medicine.schedule} \u2014 ${timing}`,
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute: 0,
        },
      });
      ids.push(id);
    } catch {
      // Scheduling not supported in Expo Go — requires EAS dev build
    }
  }
  return ids;
}

export async function cancelMedicineNotifications(notificationIds: string[]): Promise<void> {
  if (Platform.OS === 'web') return;
  for (const id of notificationIds) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch {
      // ignore
    }
  }
}

export async function getAllScheduledNotifications() {
  if (Platform.OS === 'web') return [];
  return Notifications.getAllScheduledNotificationsAsync();
}
