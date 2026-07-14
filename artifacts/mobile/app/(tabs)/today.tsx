import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useMed } from '@/context/MedContext';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

const TIMINGS = ['morning', 'afternoon', 'evening', 'night'] as const;

const TIMING_META: Record<string, { label: string; icon: IoniconsName; time: string }> = {
  morning:   { label: 'Morning',   icon: 'sunny-outline',        time: '8:00 AM' },
  afternoon: { label: 'Afternoon', icon: 'partly-sunny-outline', time: '1:00 PM' },
  evening:   { label: 'Evening',   icon: 'sunset-outline',       time: '6:00 PM' },
  night:     { label: 'Night',     icon: 'moon-outline',         time: '9:00 PM' },
};

export default function TodayScreen() {
  const colors = useColors();
  const { medicines, toggleDose, isDoseTaken } = useMed();
  const insets = useSafeAreaInsets();
  const today = new Date().toISOString().split('T')[0]!;
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const totalDoses = medicines.reduce(
    (acc, m) => acc + m.timing.filter(t => TIMINGS.includes(t as typeof TIMINGS[number])).length,
    0
  );
  const takenDoses = medicines.reduce(
    (acc, m) =>
      acc +
      m.timing.filter(
        t => TIMINGS.includes(t as typeof TIMINGS[number]) && isDoseTaken(m.id, today, t)
      ).length,
    0
  );
  const pct = totalDoses > 0 ? Math.round((takenDoses / totalDoses) * 100) : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 16, paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Text style={[styles.pageTitle, { color: colors.foreground }]}>Today</Text>
          <Text style={[styles.date, { color: colors.mutedForeground }]}>
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </Text>
        </View>

        {/* Progress card */}
        <View style={[styles.progressCard, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
          <View style={styles.progressTop}>
            <Text style={[styles.progressLabel, { color: colors.mutedForeground }]}>
              DAILY PROGRESS
            </Text>
            <Text style={[styles.progressPct, { color: colors.primary }]}>{pct}%</Text>
          </View>
          <Text style={[styles.progressCount, { color: colors.foreground }]}>
            <Text style={{ color: colors.primary }}>{takenDoses}</Text>
            <Text style={{ color: colors.mutedForeground }}> / {totalDoses} doses</Text>
          </Text>
          <View style={[styles.bar, { backgroundColor: colors.muted, borderRadius: 4 }]}>
            <View
              style={[
                styles.barFill,
                {
                  width: `${pct}%` as `${number}%`,
                  backgroundColor: colors.primary,
                  borderRadius: 4,
                },
              ]}
            />
          </View>
        </View>

        {/* Doses by timing */}
        {medicines.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="today-outline" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No medicines today</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Add medicines from the Home tab
            </Text>
          </View>
        ) : (
          TIMINGS.map(timing => {
            const medsForTiming = medicines.filter(m => m.timing.includes(timing));
            if (medsForTiming.length === 0) return null;
            const meta = TIMING_META[timing]!;
            return (
              <View key={timing} style={{ gap: 8 }}>
                <View style={styles.timingHeader}>
                  <Ionicons name={meta.icon} size={15} color={colors.primary} />
                  <Text style={[styles.timingLabel, { color: colors.foreground }]}>
                    {meta.label}
                  </Text>
                  <Text style={[styles.timingTime, { color: colors.mutedForeground }]}>
                    {meta.time}
                  </Text>
                </View>

                {medsForTiming.map(med => {
                  const taken = isDoseTaken(med.id, today, timing);
                  return (
                    <TouchableOpacity
                      key={med.id}
                      style={[
                        styles.doseRow,
                        {
                          backgroundColor: taken ? colors.primary + '12' : colors.card,
                          borderRadius: colors.radius,
                          borderWidth: 1,
                          borderColor: taken ? colors.primary + '40' : 'transparent',
                        },
                      ]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        toggleDose(med.id, today, timing);
                      }}
                      activeOpacity={0.7}
                    >
                      <View
                        style={[
                          styles.checkbox,
                          {
                            backgroundColor: taken ? colors.primary : 'transparent',
                            borderColor: taken ? colors.primary : colors.border,
                            borderRadius: 12,
                          },
                        ]}
                      >
                        {taken && (
                          <Ionicons name="checkmark" size={13} color="#000" />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.medName,
                            {
                              color: taken ? colors.mutedForeground : colors.foreground,
                              textDecorationLine: taken ? 'line-through' : 'none',
                            },
                          ]}
                        >
                          {med.name}
                        </Text>
                        <Text style={[styles.medSched, { color: colors.mutedForeground }]}>
                          {med.schedule}
                        </Text>
                      </View>
                      {taken && (
                        <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 20 },
  pageTitle: { fontSize: 28, fontFamily: 'Inter_700Bold', letterSpacing: -0.5 },
  date: { fontSize: 14, fontFamily: 'Inter_400Regular', marginTop: 2 },
  progressCard: { padding: 16, gap: 8 },
  progressTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressLabel: { fontSize: 11, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.8 },
  progressPct: { fontSize: 22, fontFamily: 'Inter_700Bold' },
  progressCount: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  bar: { height: 6, overflow: 'hidden' },
  barFill: { height: 6 },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 48 },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  timingHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timingLabel: { fontSize: 15, fontFamily: 'Inter_600SemiBold', flex: 1 },
  timingTime: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  doseRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  checkbox: { width: 24, height: 24, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  medName: { fontSize: 15, fontFamily: 'Inter_500Medium' },
  medSched: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
});
