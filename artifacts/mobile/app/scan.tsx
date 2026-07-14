import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';

export default function ScanScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const processImage = async (base64: string, mimeType: string) => {
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const domain = process.env.EXPO_PUBLIC_DOMAIN;
      const res = await fetch(`https://${domain}/api/extract-prescription`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      const data = (await res.json()) as { medicines: unknown[] };
      router.replace({
        pathname: '/results',
        params: { medicines: JSON.stringify(data.medicines) },
      });
    } catch {
      Alert.alert(
        'Scan Failed',
        'Could not read prescription. Try a clearer, well-lit photo.'
      );
      setLoading(false);
    }
  };

  const pickFromGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setPreviewUri(asset.uri);
      await processImage(asset.base64 ?? '', asset.mimeType ?? 'image/jpeg');
    }
  };

  const pickFromCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Camera access is needed to scan prescriptions.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.85,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setPreviewUri(asset.uri);
      await processImage(asset.base64 ?? '', asset.mimeType ?? 'image/jpeg');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Scan Prescription</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <View style={styles.loadingCenter}>
          <View style={[styles.loadingCard, { backgroundColor: colors.card, borderRadius: 24 }]}>
            <View style={[styles.loaderRing, { borderColor: colors.primary }]}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
            <Text style={[styles.loadingTitle, { color: colors.foreground }]}>
              Analyzing prescription
            </Text>
            <Text style={[styles.loadingSubtitle, { color: colors.mutedForeground }]}>
              Gemini AI is identifying medicines from your image
            </Text>
          </View>
        </View>
      ) : (
        <View style={[styles.body, { paddingBottom: insets.bottom + 20 }]}>
          {/* Preview or placeholder */}
          {previewUri ? (
            <Image
              source={{ uri: previewUri }}
              style={[styles.preview, { borderRadius: colors.radius }]}
              resizeMode="cover"
            />
          ) : (
            <View
              style={[
                styles.placeholder,
                {
                  backgroundColor: colors.card,
                  borderRadius: 20,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[styles.scanFrame, { borderColor: colors.primary + '60' }]}
              >
                <View style={[styles.corner, styles.cornerTL, { borderColor: colors.primary }]} />
                <View style={[styles.corner, styles.cornerTR, { borderColor: colors.primary }]} />
                <View style={[styles.corner, styles.cornerBL, { borderColor: colors.primary }]} />
                <View style={[styles.corner, styles.cornerBR, { borderColor: colors.primary }]} />
                <Ionicons name="document-text-outline" size={52} color={colors.mutedForeground} />
              </View>
              <Text style={[styles.placeholderText, { color: colors.mutedForeground }]}>
                Point camera at your prescription or select from gallery
              </Text>
            </View>
          )}

          {/* Action buttons */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.primary }]}
              onPress={pickFromCamera}
              activeOpacity={0.8}
            >
              <Ionicons name="camera-outline" size={22} color="#000" />
              <Text style={styles.actionBtnText}>Camera</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.card }]}
              onPress={pickFromGallery}
              activeOpacity={0.8}
            >
              <Ionicons name="images-outline" size={22} color={colors.foreground} />
              <Text style={[styles.actionBtnText, { color: colors.foreground }]}>Gallery</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const CORNER_SIZE = 24;

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  title: { fontSize: 17, fontFamily: 'Inter_600SemiBold' },
  body: { flex: 1, paddingHorizontal: 20, gap: 20, justifyContent: 'center' },
  placeholder: {
    flex: 1,
    maxHeight: 380,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    borderWidth: 1,
    borderStyle: 'dashed',
    padding: 32,
  },
  scanFrame: {
    width: 130,
    height: 130,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderWidth: 3,
  },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },
  placeholderText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 20,
  },
  preview: { flex: 1, maxHeight: 380, width: '100%' },
  actions: { flexDirection: 'row', gap: 12 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
  },
  actionBtnText: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: '#000' },
  loadingCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  loadingCard: { width: '100%', padding: 36, alignItems: 'center', gap: 20 },
  loaderRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  loadingSubtitle: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 20 },
});
