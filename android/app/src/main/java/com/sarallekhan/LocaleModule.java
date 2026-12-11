package com.sarallekhan;

import android.app.Activity;
import android.app.LocaleManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.content.res.Resources;
import android.os.Build;
import android.os.LocaleList;
import android.util.Log;

import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;

import java.util.Locale;

public class LocaleModule extends ReactContextBaseJavaModule {
    private static final String TAG = "LocaleModule";
    public static final String PREFS_NAME = "saral_lekhan_locale";
    public static final String KEY_LOCALE_TAG = "app_locale_tag";
    public static final String KEY_SYNCED_TAG = "synced_os_locale_tag";

    private final ReactApplicationContext reactContext;

    public LocaleModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
    }

    @Override
    public String getName() {
        return "LocaleModule";
    }

    private String normalizeTag(String input) {
        if (input == null) return "en";
        String clean = input.trim().toLowerCase(Locale.US);
        switch (clean) {
            case "hi":
            case "hi-in":
                return "hi";
            case "mr":
            case "mr-in":
                return "mr";
            case "bn":
            case "bn-in":
                return "bn";
            case "te":
            case "te-in":
                return "te";
            case "ta":
            case "ta-in":
                return "ta";
            case "en":
            case "en-in":
            case "en-us":
            default:
                return "en";
        }
    }

    @ReactMethod
    public void setAppLocale(String languageCode, boolean recreateOnLegacy, Promise promise) {
        try {
            final String tag = normalizeTag(languageCode);
            SharedPreferences prefs = reactContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String previousTag = prefs.getString(KEY_LOCALE_TAG, "");
            prefs.edit()
                    .putString(KEY_LOCALE_TAG, tag)
                    .putString(KEY_SYNCED_TAG, tag)
                    .apply();

            final Locale targetLocale = Locale.forLanguageTag(tag);
            Locale.setDefault(targetLocale);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                LocaleManager localeManager = reactContext.getSystemService(LocaleManager.class);
                if (localeManager != null) {
                    LocaleList currentLocales = localeManager.getApplicationLocales();
                    String currentTag = currentLocales.isEmpty() ? "" : normalizeTag(currentLocales.get(0).getLanguage());
                    if (!tag.equals(currentTag)) {
                        final Activity activity = getCurrentActivity();
                        if (activity != null) {
                            activity.runOnUiThread(() ->
                                    localeManager.setApplicationLocales(LocaleList.forLanguageTags(tag))
                            );
                        } else {
                            localeManager.setApplicationLocales(LocaleList.forLanguageTags(tag));
                        }
                    }
                }
                promise.resolve(tag);
                return;
            }

            // Android 12 and below: update both Application and Activity configurations
            applyLegacyLocale(reactContext.getResources(), targetLocale);
            final Activity activity = getCurrentActivity();
            if (activity != null) {
                applyLegacyLocale(activity.getResources(), targetLocale);
                if (recreateOnLegacy && !tag.equals(previousTag)) {
                    activity.runOnUiThread(activity::recreate);
                }
            }

            promise.resolve(tag);
        } catch (Exception e) {
            Log.e(TAG, "Failed to update application locale", e);
            promise.reject("ERR_LOCALE_SYNC", e.getMessage(), e);
        }
    }

    @ReactMethod
    public void getAppLocale(Promise promise) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                LocaleManager localeManager = reactContext.getSystemService(LocaleManager.class);
                if (localeManager != null) {
                    LocaleList locales = localeManager.getApplicationLocales();
                    if (!locales.isEmpty()) {
                        promise.resolve(normalizeTag(locales.get(0).getLanguage()));
                        return;
                    }
                }
            }
            SharedPreferences prefs = reactContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String saved = prefs.getString(KEY_LOCALE_TAG, null);
            promise.resolve(saved != null ? normalizeTag(saved) : null);
        } catch (Exception e) {
            promise.resolve(null);
        }
    }

    @ReactMethod
    public void getExternalLocaleOverride(Promise promise) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                LocaleManager localeManager = reactContext.getSystemService(LocaleManager.class);
                if (localeManager != null) {
                    LocaleList locales = localeManager.getApplicationLocales();
                    if (!locales.isEmpty()) {
                        String osTag = normalizeTag(locales.get(0).getLanguage());
                        SharedPreferences prefs = reactContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                        String lastSynced = prefs.getString(KEY_SYNCED_TAG, "");
                        if (!osTag.equals(lastSynced)) {
                            prefs.edit()
                                    .putString(KEY_LOCALE_TAG, osTag)
                                    .putString(KEY_SYNCED_TAG, osTag)
                                    .apply();
                            promise.resolve(osTag);
                            return;
                        }
                    }
                }
            }
            promise.resolve(null);
        } catch (Exception e) {
            promise.resolve(null);
        }
    }

    @SuppressWarnings("deprecation")
    private void applyLegacyLocale(Resources resources, Locale locale) {
        if (resources == null || locale == null) return;
        Configuration config = new Configuration(resources.getConfiguration());
        config.setLocale(locale);
        config.setLayoutDirection(locale);
        resources.updateConfiguration(config, resources.getDisplayMetrics());
    }
}
