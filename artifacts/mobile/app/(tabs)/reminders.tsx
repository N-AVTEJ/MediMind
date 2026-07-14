import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColors } from '@/hooks/useColors';
import { useMed } from '@/context/MedContext';
import {
  requestNotificationPermission,
  scheduleMedicineNotifications,
  cancelMedicineNotifications,
} from '@/services/notifications';
import { Medicine } from '@/types/medicine';

const PREFS_KEY = '@medmind_reminder_prefs';
type ReminderPrefs = Record<string, boolean>;

const TIMING_TIMES: Record<string, string> = {
  morning: '8:00 AM',
  afternoon: '1:00 PM',
  evening: '6:00 PM',
  night: '9:00 PM',
};

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];
const TIMING_ICONS: Record<string, IoniconsName> = {
  morning: 'sunny-outline',
  afternoon: 'partly-sunny-outline',
  evening: 'sunset-outline',
  night: 'moon-outline',
};

export default function RemindersScreen() {
  const colors = useColors();
  const { medicines } = useMed();
  const insets = useSafeAreaInsets();
  const [prefs, setPrefs] = useState<ReminderPrefs>({});
  const [permGranted, setPermGranted] = useState(false);
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  useEffect(() => {
    (async () => {
      const granted = await requestNotificationPermission();
      setPermGranted(granted);
      const raw = await AsyncStorage.getItem(PREFS_KEY);
      if (raw) setPrefs(JSON.parse(raw));
    })();
  }, []);

  const savePrefs = async (updated: ReminderPrefs) => {
    setPrefs(updated);
    await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(updated));
  };

  const toggleReminder = async (med: Medicine) => {
    if (!permGranted && Platform.OS !== 'web') {
      Alert.alert(
        'Notifications Disabled',
        'Please enable notifications in your device Settings to use reminders.'
      );
      return;
    }
    const current = prefs[med.id] ?? false;
    if (!current) {
      await scheduleMedicineNotifications(med);
      await savePrefs({ ...prefs, [med.id]: true });
    } else {
      if (med.notificationIds?.length) {
        await cancelMedicineNotifications(med.notificationIds);
      }
      await savePrefs({ ...prefs, [med.id]: false });
    }
  };

  const scheduleTimings = (med: Medicine) =>
    med.timing.filter(t => Object.keys(TIMING_TIMES).includes(t));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 16, paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.pageTitle, { color: colors.foreground }]}>Reminders</Text>

        {/* Permission banner */}
        {!permGranted && Platform.OS !== 'web' && (
          <View
            style={[
              styles.permBanner,
              { backgroundColor: '#f59e0b18', borderRadius: colors.radius, borderColor: '#f59e0b30', borderWidth: 1 },
            ]}
          >
            <Ionicons name="warning-outline" size={18} color="#f59e0b" />
            <Text style={[styles.permText, { color: '#f59e0b' }]}>
              Notification permission required. Enable it in Settings to receive daily medicine reminders.
            </Text>
          </View>
        )}

        {/* Dev build note */}
        <View
          style={[
            styles.noteBanner,
            { backgroundColor: colors.card, borderRadius: colors.radius },
          ]}
        >
          <Ionicons name="information-circle-outline" size={16} color={colors.mutedForeground} />
          <Text style={[styles.noteText, { color: colors.mutedForeground }]}>
            Background notifications require an EAS dev build. Use eas.json (included) to build.
          </Text>
        </View>

        {medicines.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="notifications-outline" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No reminders yet</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Add medicines from the Home tab to configure reminders
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {medicines.map(med => {
              const enabled = prefs[med.id] ?? false;
              const times = scheduleTimings(med);
              return (
                <View
                  key={med.id}
                  style={[styles.card, { backgroundColor: colors.card, borderRadius: colors.radius }]}
                >
                  <View style={styles.cardHeader}>
                    <View
                      style={[
                        styles.iconWrap,
                        { backgroundColor: enabled ? colors.primary + '15' : colors.muted, borderRadius: 10 },
                      ]}
                    >
                      <Ionicons
                        name="alarm-outline"
                        size={18}
                        color={enabled ? colors.primary : colors.mutedForeground}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.medName, { color: colors.foreground }]} numberOfLines={1}>
                        {med.name}
                      </Text>
                      <Text style={[styles.medSchedule, { color: colors.mutedForeground }]}>
                        {med.schedule}
                      </Text>
                    </View>
                    <Switch
                      value={enabled}
                      onValueChange={() => toggleReminder(med)}
                      trackColor={{ false: colors.muted, true: colors.primary + '60' }}
                      thumbColor={enabled ? colors.primary : colors.mutedForeground}
                    />
                  </View>

                  {enabled && times.length > 0 && (
                    <View
                      style={[styles.timesList, { borderTopColor: colors.border }]}
                    >
                      {times.map(t => (
                        <View key={t} style={styles.timeRow}>
                          <Ionicons
                            name={TIMING_ICONS[t] ?? 'time-outline'}
                            size={13}
                            color={colors.primary}
                          />
                          <Text style={[styles.timeText, { color: colors.mutedForeground }]}>
                            {t.charAt(0).toUpperCase() + t.slice(1)} — {TIMING_TIMES[t]}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 16 },
  pageTitle: { fontSize: 28, fontFamily: 'Inter_700Bold', letterSpacing: -0.5 },
  permBanner: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 14 },
  permText: { flex: 1, fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 19 },
  noteBanner: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', padding: 12 },
  noteText: { flex: 1, fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 17 },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 48 },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  card: { padding: 16 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconWrap: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  medName: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  medSchedule: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  timesList: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 12, paddingTop: 12, gap: 8 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timeText: { fontSize: 13, fontFamily: 'Inter_400Regular' },
});
