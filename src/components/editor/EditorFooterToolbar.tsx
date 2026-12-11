import React, { useMemo } from 'react';
import { View, Text, Pressable, StyleSheet, LayoutChangeEvent } from 'react-native';
import { actions, RichEditor, RichToolbar } from 'react-native-pell-rich-editor';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../store/themeStore';
import { useTypography } from '../../store/typographyStore';
import { AppLanguage } from '../../store/settingsStore';
import { usesDandaPunctuation } from '../../utils/appLocale';
import { AppIcon } from '../ui/AppIcon';

interface EditorFooterToolbarProps {
  richText: React.RefObject<RichEditor | null>;
  language: AppLanguage;
  loc: any;
  hasApiKey: boolean;
  isGenerating: boolean;
  ttsEnabled: boolean;
  isSpeaking: boolean;
  charCount: number;
  wordCountValue: number;
  onLayout: (event: LayoutChangeEvent) => void;
  onOpenAi: () => void;
  onOpenFindReplace: () => void;
  onOpenLink: () => void;
  onOpenImage: () => void;
  onOpenTable: () => void;
  onInsertPunctuation: (char: string) => void;
  onToggleSpeech: () => void;
}

/**
 * Shared docked editor action bar, RichToolbar formatting strip, and live word count footer.
 */
export function EditorFooterToolbar({
  richText,
  language,
  loc,
  hasApiKey,
  isGenerating,
  ttsEnabled,
  isSpeaking,
  charCount,
  wordCountValue,
  onLayout,
  onOpenAi,
  onOpenFindReplace,
  onOpenLink,
  onOpenImage,
  onOpenTable,
  onInsertPunctuation,
  onToggleSpeech,
}: EditorFooterToolbarProps) {
  const theme = useTheme();
  const type = useTypography();
  const insets = useSafeAreaInsets();
  const { colors, font } = theme;

  const s = useMemo(
    () =>
      StyleSheet.create({
        bottomControls: {
          backgroundColor: colors.bg,
          borderTopWidth: 1,
          borderTopColor: colors.strokeDim,
          paddingBottom: Math.max(insets.bottom, 8),
        },
        bottomActions: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          paddingVertical: 10,
        },
        sparkBtn: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          backgroundColor: hasApiKey ? colors.accentBg : 'transparent',
          paddingHorizontal: 12,
          paddingVertical: 6,
          minHeight: 36,
          borderRadius: 10,
          borderCurve: 'continuous',
          borderWidth: 1,
          borderColor: hasApiKey ? colors.accent : colors.strokeDim,
        },
        sparkText: {
          fontFamily: font.sansSemi,
          fontSize: 13,
          color: hasApiKey ? colors.accent : colors.inkDim,
        },
        utilityActions: {
          flexDirection: 'row',
          gap: 16,
          alignItems: 'center',
        },
        toolbarRoot: {
          backgroundColor: colors.bgRaised,
          borderTopWidth: 0,
          borderTopColor: colors.stroke,
          paddingHorizontal: 6,
          paddingTop: 4,
          paddingBottom: 4,
          height: 44,
        },
        toolbarItem: {
          height: 36,
          minHeight: 36,
          borderRadius: 10,
          alignItems: 'center',
          justifyContent: 'center',
          marginHorizontal: 2,
          marginVertical: 0,
        },
        bottomBar: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 20,
          paddingTop: 10,
          backgroundColor: colors.bg,
          borderTopWidth: 1,
          borderTopColor: colors.strokeDim,
        },
        bottomBarText: {
          ...type.labelMedium,
          fontFamily: font.mono,
          fontVariant: ['tabular-nums'],
          color: colors.inkDim,
        },
        ttsBtn: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingVertical: 4,
          paddingHorizontal: 8,
          borderRadius: 8,
          backgroundColor: isSpeaking ? colors.accentBg : 'transparent',
        },
        ttsText: {
          fontFamily: font.sansSemi,
          fontSize: 12,
          color: isSpeaking ? colors.accent : colors.inkDim,
        },
      }),
    [colors, font, hasApiKey, insets.bottom, isSpeaking, type.labelMedium]
  );

  const toolbarActions = useMemo(
    () => [
      actions.setBold,
      actions.setItalic,
      actions.setUnderline,
      actions.heading1,
      actions.heading2,
      actions.checkboxList,
      actions.insertBulletsList,
      actions.insertOrderedList,
      actions.blockquote,
      actions.code,
      actions.insertLink,
      actions.insertImage,
      'insertTable',
      actions.line,
      ...(usesDandaPunctuation(language) ? ['insertPurnaViram', 'insertDoublePurnaViram'] : []),
    ],
    [language]
  );

  return (
    <View style={s.bottomControls} onLayout={onLayout}>
      <View style={s.bottomActions}>
        <Pressable
          onPress={onOpenAi}
          disabled={isGenerating}
          style={s.sparkBtn}
          accessibilityLabel={loc.plusFeatures?.sparkAiTitle || 'Spark AI'}
        >
          <AppIcon name="sparkles" size={18} color={hasApiKey ? colors.accent : colors.inkDim} />
          <Text style={s.sparkText}>{loc.plusFeatures?.sparkAiTitle || 'Spark AI'}</Text>
        </Pressable>

        <View style={s.utilityActions}>
          <Pressable
            onPress={() => richText.current?.sendAction(actions.undo, 'result')}
            hitSlop={theme.hitSlop}
            accessibilityLabel="Undo"
          >
            <AppIcon name="undo" size={20} color={colors.inkMid} />
          </Pressable>
          <Pressable
            onPress={() => richText.current?.sendAction(actions.redo, 'result')}
            hitSlop={theme.hitSlop}
            accessibilityLabel="Redo"
          >
            <AppIcon name="redo" size={20} color={colors.inkMid} />
          </Pressable>
          <Pressable
            onPress={onOpenFindReplace}
            hitSlop={theme.hitSlop}
            accessibilityLabel={loc.editor?.findReplace || 'Find and replace'}
          >
            <AppIcon name="search" size={20} color={colors.inkMid} />
          </Pressable>
        </View>
      </View>

      <RichToolbar
        editor={richText}
        style={s.toolbarRoot}
        iconTint={colors.ink}
        selectedIconTint={colors.accent}
        disabledIconTint={colors.inkDim}
        iconSize={18}
        iconGap={24}
        itemStyle={s.toolbarItem}
        flatContainerStyle={{ paddingBottom: 4 }}
        selectedButtonStyle={{
          backgroundColor: 'transparent',
          borderBottomWidth: 2.5,
          borderBottomColor: colors.accent,
        }}
        unselectedButtonStyle={{ backgroundColor: 'transparent' }}
        actions={toolbarActions}
        iconMap={{
          [actions.heading1]: ({ tintColor }: any) => (
            <Text style={{ color: tintColor, fontWeight: 'bold' }}>H1</Text>
          ),
          [actions.heading2]: ({ tintColor }: any) => (
            <Text style={{ color: tintColor, fontWeight: 'bold' }}>H2</Text>
          ),
          [actions.insertLink]: ({ tintColor }: any) => (
            <AppIcon name="link" size={18} color={tintColor} />
          ),
          [actions.insertImage]: ({ tintColor }: any) => (
            <AppIcon name="image" size={18} color={tintColor} />
          ),
          insertTable: ({ tintColor }: any) => (
            <AppIcon name="table" size={18} color={tintColor} />
          ),
          [actions.checkboxList]: ({ tintColor }: any) => (
            <AppIcon name="checkbox" size={18} color={tintColor} />
          ),
          [actions.line]: ({ tintColor }: any) => (
            <AppIcon name="minus" size={18} color={tintColor} />
          ),
          [actions.code]: ({ tintColor }: any) => (
            <Text
              style={{
                color: tintColor,
                fontFamily: font.mono,
                fontSize: 13,
                fontWeight: '700',
                includeFontPadding: false,
              }}
            >
              {'</>'}
            </Text>
          ),
          insertPurnaViram: ({ tintColor }: any) => (
            <Text style={{ color: tintColor, fontWeight: 'bold' }}>{'\u0964'}</Text>
          ),
          insertDoublePurnaViram: ({ tintColor }: any) => (
            <Text style={{ color: tintColor, fontWeight: 'bold' }}>{'\u0965'}</Text>
          ),
        }}
        onInsertLink={onOpenLink}
        onPressAddImage={onOpenImage}
        insertPurnaViram={() => onInsertPunctuation('\u0964')}
        insertDoublePurnaViram={() => onInsertPunctuation('\u0965')}
        insertTable={onOpenTable}
      />

      <View style={s.bottomBar}>
        <Text style={s.bottomBarText}>
          {charCount} {loc.editor.chars} | {wordCountValue} {loc.editor.words}
        </Text>
        {ttsEnabled && (
          <Pressable
            onPress={onToggleSpeech}
            style={s.ttsBtn}
            hitSlop={theme.hitSlop}
            accessibilityLabel={isSpeaking ? (loc.editor?.stop || 'Stop') : (loc.editor?.listen || 'Listen')}
          >
            <AppIcon
              name={isSpeaking ? 'pauseBars' : 'volume'}
              size={16}
              color={isSpeaking ? colors.accent : colors.inkDim}
            />
            <Text style={s.ttsText}>
              {isSpeaking ? (loc.editor?.stop || 'Stop') : (loc.editor?.listen || 'Listen')}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
