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
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

interface RowProps {
  icon: IoniconsName;
  label: string;
  sublabel?: string;
  onPress?: () => void;
  destructive?: boolean;
  chevron?: boolean;
}

function SettingRow({ icon, label, sublabel, onPress, destructive, chevron = true }: RowProps) {
  const colors = useColors();
  return (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: colors.border }]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.6 : 1}
    >
      <View
        style={[
          styles.rowIcon,
          {
            backgroundColor: destructive ? '#ef444418' : colors.primary + '15',
            borderRadius: 8,
          },
        ]}
      >
        <Ionicons name={icon} size={18} color={destructive ? '#ef4444' : colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowLabel, { color: destructive ? '#ef4444' : colors.foreground }]}>
          {label}
        </Text>
        {sublabel ? (
          <Text style={[styles.rowSublabel, { color: colors.mutedForeground }]}>{sublabel}</Text>
        ) : null}
      </View>
      {onPress && chevron && (
        <Ionicons name="chevron-forward" size={15} color={colors.mutedForeground} />
      )}
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const clearAllData = () => {
    Alert.alert(
      'Clear All Data',
      'This will remove all medicines, dose logs, and reminders. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.clear();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            Alert.alert('Cleared', 'All data removed. Restart the app to refresh.');
          },
        },
      ]
    );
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
        <Text style={[styles.pageTitle, { color: colors.foreground }]}>Settings</Text>

        {/* App section */}
        <View>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>APP</Text>
          <View style={[styles.section, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
            <SettingRow
              icon="notifications-outline"
              label="Notification Times"
              sublabel="Morning 8am · Afternoon 1pm · Evening 6pm · Night 9pm"
              chevron={false}
            />
            <SettingRow
              icon="build-outline"
              label="EAS Dev Build Required"
              sublabel="Background notifications need an EAS dev client build"
              chevron={false}
            />
          </View>
        </View>

        {/* Info section */}
        <View>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>INFO</Text>
          <View style={[styles.section, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
            <SettingRow icon="scan-outline" label="Scan prescriptions with AI" chevron={false} />
            <SettingRow icon="shield-checkmark-outline" label="Data stored locally on device" chevron={false} />
            <SettingRow icon="flash-outline" label="Powered by Gemini 2.0 Flash" chevron={false} />
          </View>
        </View>

        {/* Danger zone */}
        <View>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>DATA</Text>
          <View style={[styles.section, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
            <SettingRow
              icon="trash-outline"
              label="Clear All Data"
              onPress={clearAllData}
              destructive
            />
          </View>
        </View>

        {/* Version */}
        <View style={styles.versionBlock}>
          <Text style={[styles.versionText, { color: colors.mutedForeground }]}>MedMind v1.0.0</Text>
          <View style={[styles.versionBadge, { backgroundColor: colors.primary + '15', borderRadius: 10 }]}>
            <Ionicons name="sparkles" size={12} color={colors.primary} />
            <Text style={[styles.versionBadgeText, { color: colors.primary }]}>
              Gemini AI
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 12 },
  pageTitle: { fontSize: 28, fontFamily: 'Inter_700Bold', letterSpacing: -0.5, marginBottom: 8 },
  sectionLabel: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1,
    paddingHorizontal: 4,
    marginBottom: 6,
  },
  section: { overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontSize: 15, fontFamily: 'Inter_500Medium' },
  rowSublabel: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2, lineHeight: 16 },
  versionBlock: { alignItems: 'center', gap: 8, paddingTop: 8 },
  versionText: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  versionBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5 },
  versionBadgeText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
});
