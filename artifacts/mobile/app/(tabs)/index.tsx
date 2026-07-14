import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useMed } from '@/context/MedContext';
import { StatCard } from '@/components/StatCard';
import { MedicineCard } from '@/components/MedicineCard';

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

export default function HomeScreen() {
  const colors = useColors();
  const { medicines, removeMedicine, toggleBought, streak, adherencePercent, dataResetOccurred } =
    useMed();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const handleDelete = (id: string) => {
    Alert.alert('Remove Medicine', 'Are you sure you want to remove this medicine?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeMedicine(id) },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 16, paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
              Good {getGreeting()}
            </Text>
            <Text style={[styles.appTitle, { color: colors.foreground }]}>MedMind</Text>
          </View>
          <View
            style={[
              styles.streakBadge,
              { backgroundColor: streak > 0 ? colors.primary + '15' : colors.card, borderRadius: 20 },
            ]}
          >
            <Ionicons name="flame" size={16} color={streak > 0 ? colors.primary : colors.mutedForeground} />
            <Text style={[styles.streakNum, { color: streak > 0 ? colors.primary : colors.mutedForeground }]}>
              {streak}
            </Text>
          </View>
        </View>

        {/* Data reset banner */}
        {dataResetOccurred && (
          <View
            style={[
              styles.resetBanner,
              { backgroundColor: '#ef444418', borderRadius: colors.radius, borderColor: '#ef444430', borderWidth: 1 },
            ]}
          >
            <Ionicons name="warning-outline" size={16} color="#ef4444" />
            <Text style={[styles.resetText, { color: '#ef4444' }]}>
              Data was reset due to an app update. Please re-add your medicines.
            </Text>
          </View>
        )}

        {/* Stats row */}
        <View style={styles.statsRow}>
          <StatCard label="Day Streak" value={streak} suffix=" days" accent />
          <StatCard label="Adherence" value={adherencePercent} suffix="%" />
          <StatCard label="Active Meds" value={medicines.length} />
        </View>

        {/* Scan CTA */}
        <TouchableOpacity
          style={[styles.scanBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push('/scan');
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="scan-outline" size={20} color="#000" />
          <Text style={styles.scanBtnText}>Scan Prescription</Text>
        </TouchableOpacity>

        {/* Medicine list */}
        {medicines.length === 0 ? (
          <View style={styles.empty}>
            <View
              style={[
                styles.emptyIconWrap,
                { backgroundColor: colors.card, borderRadius: 24 },
              ]}
            >
              <Ionicons name="medical-outline" size={40} color={colors.mutedForeground} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No medicines yet
            </Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Tap Scan Prescription above to add your first medicine
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
              YOUR MEDICINES
            </Text>
            <View style={{ gap: 10 }}>
              {medicines.map(med => (
                <MedicineCard
                  key={med.id}
                  medicine={med}
                  onDelete={() => handleDelete(med.id)}
                  onToggleBought={() => toggleBought(med.id)}
                />
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  greeting: { fontSize: 13, fontFamily: 'Inter_400Regular', textTransform: 'capitalize' },
  appTitle: { fontSize: 30, fontFamily: 'Inter_700Bold', letterSpacing: -0.8 },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7 },
  streakNum: { fontSize: 17, fontFamily: 'Inter_700Bold' },
  resetBanner: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', padding: 12 },
  resetText: { flex: 1, fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 19 },
  statsRow: { flexDirection: 'row', gap: 10 },
  scanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  scanBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#000' },
  sectionTitle: { fontSize: 11, fontFamily: 'Inter_600SemiBold', letterSpacing: 1 },
  empty: { alignItems: 'center', gap: 14, paddingVertical: 40 },
  emptyIconWrap: { width: 80, height: 80, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 19, fontFamily: 'Inter_700Bold' },
  emptyText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 21,
  },
});
