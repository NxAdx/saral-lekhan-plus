import { NativeModules, Platform } from 'react-native';
import type { AppLanguage } from '../store/settingsStore';

const { LocaleModule } = NativeModules;

export const APP_LANGUAGE_TO_BCP47: Record<AppLanguage, string> = {
  En: 'en',
  Hi: 'hi',
  Mr: 'mr',
  Bn: 'bn',
  Te: 'te',
  Ta: 'ta',
};

export const APP_LANGUAGE_TO_INTL: Record<AppLanguage, string> = {
  En: 'en-IN',
  Hi: 'hi-IN',
  Mr: 'mr-IN',
  Bn: 'bn-IN',
  Te: 'te-IN',
  Ta: 'ta-IN',
};

export function toBcp47Tag(lang: AppLanguage): string {
  return APP_LANGUAGE_TO_BCP47[lang] || 'en';
}

export function toIntlLocale(lang: AppLanguage): string {
  return APP_LANGUAGE_TO_INTL[lang] || 'en-IN';
}

export function bcp47ToAppLanguage(tag?: string | null): AppLanguage | null {
  if (!tag) return null;
  const clean = tag.trim().toLowerCase().split('-')[0];
  switch (clean) {
    case 'en':
      return 'En';
    case 'hi':
      return 'Hi';
    case 'mr':
      return 'Mr';
    case 'bn':
      return 'Bn';
    case 'te':
      return 'Te';
    case 'ta':
      return 'Ta';
    default:
      return null;
  }
}

export function usesDandaPunctuation(lang: AppLanguage): boolean {
  return lang === 'Hi' || lang === 'Mr' || lang === 'Bn';
}

/**
 * Detects the best Android/iOS TTS locale from note text and active app language.
 */
export function detectSpeechLocale(text: string, activeLanguage: AppLanguage): string {
  if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN';
  if (/[\u0900-\u097F]/.test(text)) return activeLanguage === 'Mr' ? 'mr-IN' : 'hi-IN';
  return toIntlLocale(activeLanguage);
}

/**
 * Keeps Android's system/WebView/TextInput context menus and configuration locale
 * aligned with Saral Lekhan's active display language.
 */
export async function syncNativeLocale(lang: AppLanguage, recreateOnLegacy = false): Promise<void> {
  if (Platform.OS !== 'android' || !LocaleModule?.setAppLocale) return;
  try {
    await LocaleModule.setAppLocale(toBcp47Tag(lang), recreateOnLegacy);
  } catch {
    // Fail softly on unsupported environments or tests
  }
}

export async function getNativeAppLocale(): Promise<AppLanguage | null> {
  if (Platform.OS !== 'android' || !LocaleModule?.getAppLocale) return null;
  try {
    const tag = await LocaleModule.getAppLocale();
    return bcp47ToAppLanguage(tag);
  } catch {
    return null;
  }
}

export async function getExternalLocaleOverride(): Promise<AppLanguage | null> {
  if (Platform.OS !== 'android' || !LocaleModule?.getExternalLocaleOverride) return null;
  try {
    const tag = await LocaleModule.getExternalLocaleOverride();
    return bcp47ToAppLanguage(tag);
  } catch {
    return null;
  }
}
