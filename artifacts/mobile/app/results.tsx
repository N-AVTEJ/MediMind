import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useMed } from '@/context/MedContext';
import { MedicineCard } from '@/components/MedicineCard';
import { Medicine, SCHEMA_VERSION, MedicineCategory } from '@/types/medicine';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

function normalizeCategory(raw: unknown): MedicineCategory {
  const valid: MedicineCategory[] = [
    'tablet','capsule','syrup','injection','drops','cream','inhaler','other',
  ];
  if (typeof raw === 'string' && valid.includes(raw as MedicineCategory)) {
    return raw as MedicineCategory;
  }
  return 'tablet';
}

export default function ResultsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { medicines: medicinesJson } = useLocalSearchParams<{ medicines: string }>();
  const { addMedicines } = useMed();

  let rawMeds: unknown[] = [];
  try {
    rawMeds = medicinesJson ? JSON.parse(medicinesJson) : [];
  } catch {
    rawMeds = [];
  }

  const meds: Medicine[] = (rawMeds as Record<string, unknown>[]).map(m => ({
    id: generateId(),
    schemaVersion: SCHEMA_VERSION,
    name: typeof m.name === 'string' ? m.name : 'Unknown Medicine',
    schedule: typeof m.schedule === 'string' ? m.schedule : '1x daily',
    timing: Array.isArray(m.timing)
      ? (m.timing as unknown[]).filter((t): t is string => typeof t === 'string')
      : [],
    days: typeof m.days === 'number' ? m.days : 30,
    daysLeft: typeof m.daysLeft === 'number' ? m.daysLeft : (typeof m.days === 'number' ? m.days : 30),
    instruction: typeof m.instruction === 'string' ? m.instruction : '',
    category: normalizeCategory(m.category),
    bought: typeof m.bought === 'boolean' ? m.bought : false,
    createdAt: new Date().toISOString(),
  }));

  const handleSave = async () => {
    if (meds.length === 0) {
      Alert.alert('No Medicines Found', 'No medicines could be extracted. Try a clearer image.');
      return;
    }
    await addMedicines(meds);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace('/');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Extracted Medicines</Text>
        <View style={{ width: 24 }} />
      </View>

      {meds.length > 0 ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingBottom: 120 }]}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[styles.countBadge, { backgroundColor: colors.primary + '15', borderRadius: 10 }]}
          >
            <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
            <Text style={[styles.countText, { color: colors.primary }]}>
              Found {meds.length} medicine{meds.length !== 1 ? 's' : ''} — review before saving
            </Text>
          </View>

          {meds.map((med, i) => (
            <MedicineCard key={i} medicine={med} />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.empty}>
          <Ionicons name="search-outline" size={56} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            No medicines found
          </Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Try again with a clearer, well-lit photo of the prescription
          </Text>
          <TouchableOpacity
            style={[styles.retryBtn, { borderColor: colors.border, borderRadius: colors.radius }]}
            onPress={() => router.back()}
          >
            <Text style={[styles.retryText, { color: colors.foreground }]}>Try Again</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Save footer */}
      {meds.length > 0 && (
        <View
          style={[
            styles.footer,
            { backgroundColor: colors.background, paddingBottom: insets.bottom + 16, borderTopColor: colors.border },
          ]}
        >
          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
            onPress={handleSave}
            activeOpacity={0.85}
          >
            <Ionicons name="checkmark-circle" size={20} color="#000" />
            <Text style={styles.saveBtnText}>
              Save {meds.length} Medicine{meds.length !== 1 ? 's' : ''}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  title: { fontSize: 17, fontFamily: 'Inter_600SemiBold' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 12 },
  countBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  countText: { fontSize: 13, fontFamily: 'Inter_500Medium', flex: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 40 },
  emptyTitle: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  emptyText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 21,
  },
  retryBtn: { marginTop: 8, borderWidth: 1, paddingHorizontal: 28, paddingVertical: 12 },
  retryText: { fontSize: 15, fontFamily: 'Inter_500Medium' },
  footer: { padding: 20, borderTopWidth: StyleSheet.hairlineWidth },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  saveBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#000' },
});
