import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, Pressable, ActivityIndicator, ScrollView, Clipboard } from 'react-native';
import * as Haptics from 'expo-haptics';
import { AppIcon } from './AppIcon';
import { useTheme } from '../../store/themeStore';
import { useSettingsStore } from '../../store/settingsStore';
import { strings } from '../../i18n/strings';
import { ThemedModal } from './ThemedModal';
import {
  startWebShareServer,
  stopWebShareServer,
  getWebShareServerStatus,
  NetworkEndpointInfo,
} from '../../utils/webServer';

interface WebShareModalProps {
  visible: boolean;
  onClose: () => void;
  onShowToast: (message: string) => void;
}

export function WebShareModal({ visible, onClose, onShowToast }: WebShareModalProps) {
  const { colors, font, radius, shadow, isDark } = useTheme();
  const language = useSettingsStore((s) => s.language);
  const loc = strings[language] || strings['En'];
  const [isRunning, setIsRunning] = useState(false);
  const [endpoints, setEndpoints] = useState<NetworkEndpointInfo[]>([]);
  const [primaryUrl, setPrimaryUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const checkStatus = useCallback(async () => {
    const status = await getWebShareServerStatus();
    if (status && status.isRunning) {
      setIsRunning(true);
      setPrimaryUrl(status.primaryUrl);
      setEndpoints(status.endpoints || []);
    } else {
      setIsRunning(false);
      setPrimaryUrl(null);
      setEndpoints(status?.endpoints || []);
    }
  }, []);

  useEffect(() => {
    if (visible) {
      checkStatus();
    }
  }, [visible, checkStatus]);

  const handleToggle = async () => {
    setLoading(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      if (isRunning) {
        await stopWebShareServer();
        setIsRunning(false);
        setPrimaryUrl(null);
        setEndpoints([]);
        onShowToast(loc.settingsScreen?.serverStoppedToast || 'Web Share server stopped');
      } else {
        const state = await startWebShareServer(8085);
        if (state && state.isRunning) {
          setIsRunning(true);
          setPrimaryUrl(state.primaryUrl);
          setEndpoints(state.endpoints);
          onShowToast(loc.settingsScreen?.serverLiveToast || 'Web Share Studio is live!');
        } else {
          onShowToast(loc.settingsScreen?.serverErrorToast || 'Could not start server. Please check Wi-Fi or Hotspot.');
        }
      }
    } catch (e) {
      onShowToast(loc.settingsScreen?.serverErrorToast || 'Error toggling Web Share');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (url: string) => {
    try {
      Clipboard.setString(url);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setCopiedUrl(url);
      onShowToast(loc.settingsScreen?.webAddressCopied || 'Web address copied!');
      setTimeout(() => setCopiedUrl(null), 2500);
    } catch (e) {
      onShowToast('URL: ' + url);
    }
  };

  const customContent = (
    <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
      <View style={{ paddingHorizontal: 20, paddingBottom: 10 }}>
        {/* Server Status Header Card */}
        <View
          style={{
            backgroundColor: isRunning ? colors.successBg : colors.bgDeep,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            padding: 16,
            borderWidth: 1,
            borderColor: isRunning ? colors.success : colors.strokeDim,
            marginBottom: 16,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: isRunning ? colors.success : colors.inkDim,
                }}
              />
              <Text style={{ fontFamily: font.sansBold, fontSize: 14, color: isRunning ? colors.success : colors.inkDim }}>
                {isRunning ? (loc.settingsScreen?.webShareOnline || 'Web Studio Online') : (loc.settingsScreen?.webShareOffline || 'Server Offline')}
              </Text>
            </View>

            {isRunning && (
              <Pressable
                onPress={checkStatus}
                hitSlop={8}
                style={{ padding: 4 }}
                accessibilityLabel="Refresh addresses"
              >
                <AppIcon name="refresh" size={16} color={colors.inkDim} />
              </Pressable>
            )}
          </View>

          {isRunning ? (
            <Text style={{ fontFamily: font.sans, fontSize: 12.5, color: colors.inkMid, lineHeight: 17 }}>
              {loc.settingsScreen?.webShareOnlineDesc || 'Open any web browser on your PC or tablet connected to your network to access your notes.'}
            </Text>
          ) : (
            <Text style={{ fontFamily: font.sans, fontSize: 12.5, color: colors.inkMid, lineHeight: 17 }}>
              {loc.settingsScreen?.webShareOfflineDesc || 'Start the local server to edit and manage notes directly from your computer browser over Hotspot or Wi-Fi.'}
            </Text>
          )}
        </View>

        {/* URLs List */}
        {isRunning && (
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontFamily: font.sansBold, fontSize: 12, color: colors.accent, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8 }}>
              {loc.settingsScreen?.webShareAddresses || 'Reachable Web Addresses'}
            </Text>

            {endpoints.length > 0 ? (
              endpoints.map((ep, idx) => {
                const url = `http://${ep.ip}:8085`;
                const isCopied = copiedUrl === url;
                const isHotspot = ep.type === 'hotspot';
                const isWifi = ep.type === 'wifi';

                return (
                  <Pressable
                    key={idx}
                    onPress={() => handleCopy(url)}
                    style={({ pressed }) => ({
                      backgroundColor: colors.bg,
                      borderRadius: radius.md,
                      borderCurve: 'continuous',
                      padding: 12,
                      borderWidth: 1,
                      borderColor: isCopied ? colors.accent : colors.strokeDim,
                      marginBottom: 8,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      opacity: pressed ? 0.8 : 1,
                      ...shadow.gentle,
                    })}
                    accessibilityLabel={`Copy ${ep.label} address`}
                  >
                    <View style={{ flex: 1, marginRight: 10 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                        <Text
                          style={{
                            fontFamily: font.sansBold,
                            fontSize: 10.5,
                            color: isHotspot ? colors.warning : isWifi ? colors.info : colors.accent,
                            backgroundColor: isHotspot ? colors.warningBg : isWifi ? colors.infoBg : colors.accentBg,
                            paddingHorizontal: 6,
                            paddingVertical: 2,
                            borderRadius: 4,
                            textTransform: 'uppercase',
                          }}
                        >
                          {ep.label}
                        </Text>
                      </View>
                      <Text
                        selectable={true}
                        style={{
                          fontFamily: font.mono || font.sansBold,
                          fontSize: 14.5,
                          color: colors.ink,
                          letterSpacing: 0.2,
                        }}
                      >
                        {url}
                      </Text>
                    </View>

                    <View
                      style={{
                        backgroundColor: isCopied ? colors.accent : colors.bgRaised,
                        paddingVertical: 6,
                        paddingHorizontal: 12,
                        borderRadius: radius.sm,
                        borderWidth: 1,
                        borderColor: isCopied ? colors.accent : colors.strokeDim,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <AppIcon name="copy" size={14} color={isCopied ? colors.onAccent : colors.ink} />
                      <Text style={{ fontFamily: font.sansSemi, fontSize: 11.5, color: isCopied ? colors.onAccent : colors.ink }}>
                        {isCopied ? (loc.settingsScreen?.copied || 'Copied') : (loc.settingsScreen?.copy || 'Copy')}
                      </Text>
                    </View>
                  </Pressable>
                );
              })
            ) : (
              <Pressable
                onPress={() => primaryUrl && handleCopy(primaryUrl)}
                style={{
                  backgroundColor: colors.bgRaised,
                  padding: 12,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: colors.strokeDim,
                }}
              >
                <Text style={{ fontFamily: font.sansBold, fontSize: 15, color: colors.accent }}>{primaryUrl || 'http://127.0.0.1:8085'}</Text>
              </Pressable>
            )}
          </View>
        )}

        {/* How-To Instructions */}
        <View
          style={{
            backgroundColor: colors.bg,
            padding: 14,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            borderWidth: 1,
            borderColor: colors.strokeDim,
            marginBottom: 16,
          }}
        >
          <Text style={{ fontFamily: font.sansBold, fontSize: 13, color: colors.ink, marginBottom: 6 }}>
            {loc.settingsScreen?.connectionModes || 'Connection Modes:'}
          </Text>
          <Text style={{ fontFamily: font.sans, fontSize: 12, color: colors.inkMid, lineHeight: 18 }}>
            <Text style={{ fontFamily: font.sansBold, color: colors.warning }}>{loc.settingsScreen?.hotspotModeTitle || 'Method 1 (Hotspot): '}</Text>
            {loc.settingsScreen?.hotspotModeDesc || 'Turn on Mobile Hotspot on this phone, connect your PC to the hotspot, and enter the Hotspot URL.'}{'\n\n'}
            <Text style={{ fontFamily: font.sansBold, color: colors.info }}>{loc.settingsScreen?.wifiModeTitle || 'Method 2 (Wi-Fi): '}</Text>
            {loc.settingsScreen?.wifiModeDesc || 'Connect both your phone and PC to the same Wi-Fi network and open the Wi-Fi address.'}
          </Text>
        </View>

        {/* Toggle Button */}
        <Pressable
          onPress={handleToggle}
          disabled={loading}
          style={({ pressed }) => ({
            backgroundColor: isRunning ? colors.dangerBg : colors.accent,
            borderWidth: isRunning ? 1.5 : 0,
            borderColor: isRunning ? colors.danger : 'transparent',
            minHeight: 48,
            paddingVertical: 13,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: loading ? 0.6 : pressed ? 0.9 : 1,
            ...shadow.gentle,
          })}
          accessibilityLabel={isRunning ? 'Stop Web Share Server' : 'Start Web Share Server'}
        >
          {loading ? (
            <ActivityIndicator color={isRunning ? colors.danger : colors.onAccent} size="small" />
          ) : (
            <Text
              style={{
                fontFamily: font.sansBold,
                fontSize: 14.5,
                color: isRunning ? colors.danger : colors.onAccent,
              }}
            >
              {isRunning ? (loc.settingsScreen?.stopWebStudio || 'Stop Web Studio Server') : (loc.settingsScreen?.startWebStudio || 'Start Web Share Studio')}
            </Text>
          )}
        </Pressable>
      </View>
    </ScrollView>
  );

  return (
    <ThemedModal
      visible={visible}
      title={loc.settingsScreen?.webShareTitle || 'Web Share Studio'}
      subtitle={loc.settingsScreen?.webShareModalSub || 'Full-screen note editing on computer browser'}
      customContent={customContent}
      actions={[
        {
          label: loc.editor?.done || 'Done',
          onPress: onClose,
          style: 'default',
        },
      ]}
      onClose={onClose}
    />
  );
}
