import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { Medicine } from '@/types/medicine';
import { TimingChip } from '@/components/TimingChip';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

const CATEGORY_ICONS: Record<string, IoniconsName> = {
  tablet: 'medical-outline',
  capsule: 'ellipse-outline',
  syrup: 'water-outline',
  injection: 'bandage-outline',
  drops: 'water-outline',
  cream: 'hand-left-outline',
  inhaler: 'cloud-outline',
  other: 'medkit-outline',
};

interface MedicineCardProps {
  medicine: Medicine;
  onDelete?: () => void;
  onToggleBought?: () => void;
}

export function MedicineCard({ medicine, onDelete, onToggleBought }: MedicineCardProps) {
  const colors = useColors();
  const icon: IoniconsName = CATEGORY_ICONS[medicine.category] ?? 'medkit-outline';
  const fillPercent = medicine.days > 0 ? (medicine.daysLeft / medicine.days) * 100 : 0;
  const isLow = fillPercent < 30;

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
      {/* Header row */}
      <View style={styles.header}>
        <View style={[styles.iconBadge, { backgroundColor: colors.primary + '15', borderRadius: 10 }]}>
          <Ionicons name={icon} size={20} color={colors.primary} />
        </View>
        <View style={styles.nameSection}>
          <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
            {medicine.name}
          </Text>
          <Text style={[styles.schedule, { color: colors.mutedForeground }]}>
            {medicine.schedule}
          </Text>
        </View>
        {onDelete && (
          <TouchableOpacity
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onDelete();
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="trash-outline" size={18} color={colors.mutedForeground} />
          </TouchableOpacity>
        )}
      </View>

      {/* Timing chips */}
      {medicine.timing.length > 0 && (
        <View style={styles.timings}>
          {medicine.timing.map(t => (
            <TimingChip key={t} timing={t} />
          ))}
        </View>
      )}

      {/* Refill progress + buy button */}
      <View style={styles.footer}>
        <View style={styles.refillSection}>
          <View style={[styles.progressBar, { backgroundColor: colors.muted, borderRadius: 4 }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.max(0, Math.min(100, fillPercent))}%` as `${number}%`,
                  backgroundColor: isLow ? '#ef4444' : colors.primary,
                  borderRadius: 4,
                },
              ]}
            />
          </View>
          <Text style={[styles.daysLeft, { color: isLow ? '#ef4444' : colors.mutedForeground }]}>
            {medicine.daysLeft}d
          </Text>
        </View>

        {onToggleBought && (
          <TouchableOpacity
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onToggleBought();
            }}
            style={[
              styles.boughtBtn,
              {
                backgroundColor: medicine.bought ? colors.primary + '20' : colors.muted,
                borderRadius: 8,
              },
            ]}
          >
            <Ionicons
              name={medicine.bought ? 'cart' : 'cart-outline'}
              size={13}
              color={medicine.bought ? colors.primary : colors.mutedForeground}
            />
            <Text style={[styles.boughtText, { color: medicine.bought ? colors.primary : colors.mutedForeground }]}>
              {medicine.bought ? 'Bought' : 'Buy'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Special instruction */}
      {!!medicine.instruction && (
        <Text style={[styles.instruction, { color: colors.mutedForeground }]} numberOfLines={2}>
          {medicine.instruction}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBadge: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  nameSection: { flex: 1 },
  name: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  schedule: { fontSize: 13, fontFamily: 'Inter_400Regular', marginTop: 2 },
  timings: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  refillSection: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  progressBar: { flex: 1, height: 4, overflow: 'hidden' },
  progressFill: { height: 4 },
  daysLeft: { fontSize: 11, fontFamily: 'Inter_500Medium', minWidth: 24 },
  boughtBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6 },
  boughtText: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  instruction: { fontSize: 12, fontFamily: 'Inter_400Regular', fontStyle: 'italic', lineHeight: 17 },
});
