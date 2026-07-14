import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useColors } from '@/hooks/useColors';

interface StatCardProps {
  label: string;
  value: string | number;
  suffix?: string;
  accent?: boolean;
}

export function StatCard({ label, value, suffix, accent }: StatCardProps) {
  const colors = useColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
      <Text style={[styles.value, { color: accent ? colors.primary : colors.foreground }]}>
        {value}
        {suffix ? <Text style={[styles.suffix, { color: colors.mutedForeground }]}>{suffix}</Text> : null}
      </Text>
      <Text style={[styles.label, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: 14,
    gap: 4,
    minHeight: 76,
    justifyContent: 'center',
  },
  value: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    letterSpacing: -0.5,
  },
  suffix: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  label: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
});
