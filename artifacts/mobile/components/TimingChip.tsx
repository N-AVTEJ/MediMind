import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

const TIMING_ICONS: Record<string, IoniconsName> = {
  morning: 'sunny-outline',
  afternoon: 'partly-sunny-outline',
  evening: 'sunset-outline',
  night: 'moon-outline',
  'with food': 'restaurant-outline',
  'before food': 'time-outline',
  'after food': 'checkmark-circle-outline',
};

interface TimingChipProps {
  timing: string;
  active?: boolean;
}

export function TimingChip({ timing, active }: TimingChipProps) {
  const colors = useColors();
  const icon: IoniconsName = TIMING_ICONS[timing] ?? 'time-outline';
  return (
    <View style={[
      styles.chip,
      {
        backgroundColor: active ? colors.primary + '20' : colors.muted,
        borderRadius: 20,
        borderWidth: active ? 1 : 0,
        borderColor: active ? colors.primary : 'transparent',
      },
    ]}>
      <Ionicons name={icon} size={11} color={active ? colors.primary : colors.mutedForeground} />
      <Text style={[styles.text, { color: active ? colors.primary : colors.mutedForeground }]}>
        {timing}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  text: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    textTransform: 'capitalize',
  },
});
