import React, { useEffect, useMemo, useState } from 'react';
import { AppState, useColorScheme, I18nManager, Text, TextInput } from 'react-native';

try {
  if (I18nManager.isRTL) {
    I18nManager.allowRTL(false);
    I18nManager.forceRTL(false);
  }
} catch (_e) {}

// Standardize on 1.0x font scaling across all scripts to eliminate layout jumps
if ((Text as any).defaultProps == null) {
  (Text as any).defaultProps = {};
}
(Text as any).defaultProps.maxFontSizeMultiplier = 1.0;
(Text as any).defaultProps.allowFontScaling = false;

if ((TextInput as any).defaultProps == null) {
  (TextInput as any).defaultProps = {};
}
(TextInput as any).defaultProps.maxFontSizeMultiplier = 1.0;
(TextInput as any).defaultProps.allowFontScaling = false;

import { Stack, useRootNavigationState } from 'expo-router';
import { ThemeProvider, DefaultTheme, DarkTheme } from '@react-navigation/native';
import * as SystemUI from 'expo-system-ui';
import * as SplashScreen from 'expo-splash-screen';
import { LockScreen } from '../components/ui/LockScreen';
import { StaticSplash } from '../components/ui/StaticSplash';
import { ToastPill } from '../components/ui/ToastPill';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { themes } from '../tokens';
import { useFonts } from '@expo-google-fonts/hind';
import { useAiStore } from '../store/aiStore';
import { useNotesStore } from '../store/notesStore';
import { useBackupStore } from '../store/backupStore';
import { useRuntimeUxFlagsStore } from '../store/runtimeUxFlagsStore';
import { log } from '../utils/Logger';
import { getExternalLocaleOverride, syncNativeLocale } from '../utils/appLocale';
import { shallow } from 'zustand/shallow';

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();



export function RootLayout(props: any) {
  const { themeId, nightMode } = useSettingsStore(
    (s) => ({ themeId: s.themeId, nightMode: s.nightMode }),
    shallow
  );

  const isAuthInitialized = useAuthStore((s) => s.isInitialized);
  const [isSettingsHydrated, setIsSettingsHydrated] = useState(false);
  const [showSplashOverlay, setShowSplashOverlay] = useState(true);

  // Monitor Settings Hydration
  useEffect(() => {
    const checkHydration = () => {
      if (useSettingsStore.persist.hasHydrated()) {
        setIsSettingsHydrated(true);
      }
    };
    checkHydration();
    // Listen for hydration finish
    const unsub = useSettingsStore.persist.onFinishHydration(() => {
      setIsSettingsHydrated(true);
    });
    return () => unsub();
  }, []);

  // Keep native Android locale synchronized with selected language
  useEffect(() => {
    if (!isSettingsHydrated) return;
    const syncLocale = async () => {
      const osOverride = await getExternalLocaleOverride();
      if (osOverride && osOverride !== useSettingsStore.getState().language) {
        useSettingsStore.setState({ language: osOverride, hasUserChosenLanguage: true });
        return;
      }
      await syncNativeLocale(useSettingsStore.getState().language, false);
    };
    syncLocale();
  }, [isSettingsHydrated]);

  // HYPER-INSTANT: Hydrate store from native pre-load props immediately
  useMemo(() => {
    if (props?.initialNotes) {
      useNotesStore.getState().bootstrap(props.initialNotes);
    }
  }, []);

  const systemColor = useColorScheme();
  const rootNavigationState = useRootNavigationState();

  const [fontsLoaded] = useFonts({
    Hind: require('../../assets/fonts/Hind-Regular.ttf'),
    'Hind-Medium': require('../../assets/fonts/Hind-Medium.ttf'),
    'Hind-SemiBold': require('../../assets/fonts/Hind-SemiBold.ttf'),
    'Hind-Bold': require('../../assets/fonts/Hind-Bold.ttf'),
    'VesperLibre-Black': require('../../assets/fonts/VesperLibre-Black.ttf'),
    'DMMono-Regular': require('../../assets/fonts/DMMono-Regular.ttf'),
    'NotoSansTelugu-Regular': require('../../assets/fonts/NotoSansTelugu-Regular.ttf'),
    'NotoSansTelugu-SemiBold': require('../../assets/fonts/NotoSansTelugu-SemiBold.ttf'),
    'NotoSansTelugu-Bold': require('../../assets/fonts/NotoSansTelugu-Bold.ttf'),
    'NotoSansTamil-Regular': require('../../assets/fonts/NotoSansTamil-Regular.ttf'),
    'NotoSansTamil-SemiBold': require('../../assets/fonts/NotoSansTamil-SemiBold.ttf'),
    'NotoSansTamil-Bold': require('../../assets/fonts/NotoSansTamil-Bold.ttf'),
    'NotoSansBengali-Regular': require('../../assets/fonts/NotoSansBengali-Regular.ttf'),
    'NotoSansBengali-SemiBold': require('../../assets/fonts/NotoSansBengali-SemiBold.ttf'),
    'NotoSansBengali-Bold': require('../../assets/fonts/NotoSansBengali-Bold.ttf'),
  });

  const isDark = nightMode === 'dark' || (nightMode === 'system' && systemColor === 'dark');
  const activePalette = themes[themeId] || themes.classic;
  const finalBgColor = activePalette[isDark ? 'dark' : 'light'].bg;
  const coreReady = !!rootNavigationState;

  // FIVE-POINT SYNC: Wait for EVERYTHING before hiding the NATIVE splash
  const isEverythingReady = useMemo(() => {
    return coreReady && fontsLoaded && isAuthInitialized && isSettingsHydrated;
  }, [coreReady, fontsLoaded, isAuthInitialized, isSettingsHydrated]);

  useEffect(() => {
    if (isEverythingReady) {
      // Small buffer to ensure JS overlay is painted
      const timer = setTimeout(() => {
        SplashScreen.hideAsync().catch(() => {});
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isEverythingReady]);

  useEffect(() => {
    const init = async () => {
      log.info('RootLayout: Starting atomic initialization.');
      useRuntimeUxFlagsStore.getState().loadFlags().catch(() => {});
      try {
        await useNotesStore.getState().initDB();
      } catch (e) {
        log.error('DB Init Failed', e as any);
      }
      setTimeout(() => {
        useAuthStore.getState().initialize().catch(() => {});
        useAiStore.getState().initialize().catch(() => {});
        useBackupStore.getState().checkAndRunAutoBackup().catch((e) => log.error('AutoBackup Init', e as any));
      }, 0);
    };
    init();

    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        useAuthStore.getState().lockApp();
      } else if (nextAppState === 'active') {
        getExternalLocaleOverride().then((osOverride) => {
          if (osOverride && osOverride !== useSettingsStore.getState().language) {
            useSettingsStore.setState({ language: osOverride, hasUserChosenLanguage: true });
          } else {
            useSettingsStore.getState().syncDeviceLanguageIfDefault();
            syncNativeLocale(useSettingsStore.getState().language, false);
          }
        });
        useBackupStore.getState().checkAndRunAutoBackup().catch((e) => log.error('AutoBackup Foreground', e as any));
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(finalBgColor).catch(() => {});
  }, [finalBgColor]);

  const navTheme = useMemo(() => ({
    dark: isDark,
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: finalBgColor,
    },
    fonts: (isDark ? (DarkTheme as any).fonts : (DefaultTheme as any).fonts),
  }) as any, [isDark, finalBgColor]);

  return (
      <ThemeProvider value={navTheme}>
        <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
          <Stack.Screen name="(main)" options={{ headerShown: false }} />
          <Stack.Screen name="editor/[id]" options={{ presentation: 'transparentModal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="editor/new" options={{ presentation: 'transparentModal', animation: 'slide_from_bottom' }} />
        </Stack>
        <LockScreen />
        <ToastPill />
        {showSplashOverlay && (
          <StaticSplash 
            themeId={themeId} 
            isDark={isDark} 
            onAnimationFinish={() => setShowSplashOverlay(false)} 
          />
        )}
      </ThemeProvider>
  );
}

export default RootLayout;
